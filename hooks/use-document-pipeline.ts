"use client";

import { useState } from "react";
import type { AppError, ExtractionResult, PipelineStage, SummaryResult } from "@/lib/types";
import { fileKind, validateFile } from "@/lib/validation";
import { extractPdf } from "@/lib/extraction/extract-pdf";
import { extractImageText } from "@/lib/extraction/extract-image-ocr";
import { extractPdfViaOcrFallback } from "@/lib/extraction/extract-pdf-ocr-fallback";
import { upload } from "@vercel/blob/client";

interface PipelineState {
  stage: PipelineStage;
  file: File | null;
  extraction: ExtractionResult | null;
  summary: SummaryResult | null;
  documentId: string | null;          // Added for share links
  error: AppError | null;
  ocrProgress: number;               
  extractionCaption: string | null;   
  extractionNotice: string | null;    
}

const initialState: PipelineState = {
  stage: "idle",
  file: null,
  extraction: null,
  summary: null,
  documentId: null,
  error: null,
  ocrProgress: 0,
  extractionCaption: null,
  extractionNotice: null,
};

export function useDocumentPipeline() {
  const [state, setState] = useState<PipelineState>(initialState);

  const selectFile = (file: File | null, customErrorMsg?: string) => {
    if (customErrorMsg) {
      setState((prev) => ({
        ...initialState,
        stage: "error",
        error: {
          stage: "validating",
          code: "unsupported_file_type",
          message: customErrorMsg,
          retryable: false,
        },
      }));
      return;
    }

    if (!file) {
      setState(initialState);
      return;
    }

    const validationError = validateFile(file);
    if (validationError) {
      setState((prev) => ({
        ...initialState,
        stage: "error",
        error: validationError,
      }));
      return;
    }

    setState({ ...initialState, file });
  };

  const removeFile = () => {
    setState(initialState);
  };

  const reset = () => {
    setState(initialState);
  };

  const retry = () => {
    if (!state.file) return;
    startPipeline();
  };

  const startPipeline = async () => {
    if (!state.file) return;

    setState((prev) => ({
      ...prev,
      stage: "extracting",
      error: null,
      extraction: null,
      summary: null,
      ocrProgress: 0,
      extractionCaption: "Extracting text...",
      extractionNotice: null,
    }));

    let extracted: ExtractionResult;
    const kind = fileKind(state.file);

    try {
      if (kind === "image") {
        setState((prev) => ({ ...prev, extractionCaption: "Reading text from your image..." }));
        extracted = await extractImageText(state.file, (pct) => {
          setState((prev) => ({ ...prev, ocrProgress: pct }));
        });
      } else {
        // PDF logic
        setState((prev) => ({ ...prev, extractionCaption: "Extracting text from your PDF..." }));
        try {
          extracted = await extractPdf(state.file);
        } catch (err: any) {
          // If unpdf found no text, trigger OCR fallback automatically
          if (err.code === "pdf_no_text_found" && err.pageCount) {
            setState((prev) => ({ 
              ...prev, 
              ocrProgress: 0,
              extractionCaption: "This looks like a scanned document — running OCR..." 
            }));
            
            extracted = await extractPdfViaOcrFallback(state.file, err.pageCount, (pct) => {
              setState((prev) => ({ ...prev, ocrProgress: pct }));
            });
            
            if (extracted.truncated) {
              setState((prev) => ({
                ...prev,
                extractionNotice: `Analyzed the first ${extracted.truncated?.pagesAnalyzed} of ${extracted.truncated?.pagesTotal} pages`
              }));
            }
          } else {
            throw err;
          }
        }
      }

      // Extraction succeeded, save to state so text viewer can render immediately
      setState((prev) => ({ ...prev, extraction: extracted, stage: "summarizing" }));

      // Phase 2: Summarization & Persistence
      // We run the Gemini call and the Blob upload concurrently to save time.
      const summaryPromise = fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text: extracted.text,
          fileName: state.file.name 
        }),
      });

      const blobPromise = upload(state.file.name, state.file, {
        access: "public",
        handleUploadUrl: "/api/blob-upload-token",
      }).catch(err => {
        console.error("Blob upload failed (non-fatal):", err);
        return null;
      });

      const [summaryResponse, blobResult] = await Promise.all([summaryPromise, blobPromise]);

      if (!summaryResponse.ok) {
        let errData;
        try {
          errData = await summaryResponse.json();
        } catch {
          throw {
            stage: "summarizing",
            code: "network_error",
            message: "Failed to communicate with the summarization server.",
            retryable: true,
          } satisfies Partial<AppError>;
        }

        throw {
          stage: "summarizing",
          code: errData.code || "ai_request_failed",
          message: errData.code === "ai_invalid_response"
            ? "The AI returned an invalid format. Please try again."
            : "Failed to generate summary.",
          retryable: true,
        } satisfies Partial<AppError>;
      }

      const summary = await summaryResponse.json();

      // Phase 3: Save to Database History (best-effort)
      let savedDocumentId = null;
      if (blobResult) {
        try {
          const persistRes = await fetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: state.file.name,
              fileSize: state.file.size,
              mimeType: state.file.type,
              blobUrl: blobResult.url,
              extractionMethod: extracted.method,
              pageCount: extracted.pageCount,
              wordCount: extracted.wordCount,
              charCount: extracted.charCount,
              shortSummary: summary.shortSummary,
              mediumSummary: summary.mediumSummary,
              longSummary: summary.longSummary,
              keyPoints: summary.keyPoints,
              improvementSuggestions: summary.improvementSuggestions
            }),
          });
          const persistData = await persistRes.json();
          if (persistData.documentId) {
            savedDocumentId = persistData.documentId;
          }
        } catch (dbErr) {
          console.error("Failed to save to database history (non-fatal):", dbErr);
        }
      }

      setState((prev) => ({
        ...prev,
        stage: "done",
        summary,
        documentId: savedDocumentId,
      }));

    } catch (error: any) {
      console.error("Pipeline error:", error);
      setState((prev) => ({
        ...prev,
        stage: "error",
        error: error as AppError,
      }));
    }
  };

  return {
    state,
    selectFile,
    removeFile,
    startPipeline,
    reset,
    retry,
  };
}
