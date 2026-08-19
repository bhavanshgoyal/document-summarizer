export type FileKind = "pdf" | "image";

export type PipelineStage =
  | "idle"
  | "validating"
  | "extracting"
  | "summarizing"
  | "done"
  | "error";

export interface ExtractionResult {
  text: string;
  method: "pdf-parse" | "ocr" | "pdf-ocr-fallback";
  pageCount?: number;         // pdf only (both pdf-parse and pdf-ocr-fallback)
  ocrConfidence?: number;     // image + pdf-ocr-fallback, 0-100, avg from tesseract.js
  charCount: number;
  wordCount: number;
  truncated?: {                // set only when pdf-ocr-fallback hit the page cap
    pagesAnalyzed: number;
    pagesTotal: number;
  };
}

export const MAX_OCR_FALLBACK_PAGES = 20; // pdf-ocr-fallback page cap — §6 Phase 3c

export interface SummaryResult {
  shortSummary: string;
  mediumSummary: string;
  longSummary: string;
  keyPoints: string[];
  improvementSuggestions: string[];
}

export type SummaryLength = "short" | "medium" | "long";

export interface AppError {
  stage: PipelineStage;
  code:
    | "unsupported_file_type"
    | "file_too_large"
    | "pdf_parse_failed"
    | "pdf_no_text_found"
    | "pdf_ocr_fallback_failed"
    | "ocr_failed"
    | "ocr_no_text_found"
    | "ai_request_failed"
    | "ai_invalid_response"
    | "network_error";
  message: string;      // human-readable, shown in <ErrorBanner>
  retryable: boolean;
}
