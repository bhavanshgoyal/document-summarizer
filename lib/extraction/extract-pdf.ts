import type { AppError, ExtractionResult } from "../types";
import { wordCount } from "../utils";

export async function extractPdf(file: File): Promise<ExtractionResult> {
  // Dynamic import to avoid SSR issues — unpdf uses pdf.js which needs browser APIs
  const { extractText, getDocumentProxy } = await import("unpdf");

  const buffer = new Uint8Array(await file.arrayBuffer());

  let pdf;
  try {
    pdf = await getDocumentProxy(buffer);
  } catch {
    throw {
      stage: "extracting",
      code: "pdf_parse_failed",
      message: "Failed to parse the PDF document.",
      retryable: true,
    } satisfies Partial<AppError>;
  }

  const { text, totalPages } = await extractText(pdf, { mergePages: true });

  if (!text || text.trim().length < 10) {
    // No embedded text layer — the pipeline hook treats this as a trigger
    // for the pdf-ocr-fallback, not a terminal error.
    throw {
      stage: "extracting",
      code: "pdf_no_text_found",
      message: "No embedded text found in PDF.",
      retryable: false,
      pageCount: totalPages,
    } as Partial<AppError> & { pageCount?: number };
  }

  return {
    text,
    method: "pdf-parse",
    pageCount: totalPages,
    charCount: text.length,
    wordCount: wordCount(text),
  };
}
