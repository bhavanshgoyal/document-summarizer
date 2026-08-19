import type { AppError, ExtractionResult } from "../types";
import { wordCount } from "../utils";

export async function extractPdf(file: File): Promise<ExtractionResult> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/extract-pdf", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      throw {
        stage: "extracting",
        code: "network_error",
        message: "Failed to communicate with the extraction server.",
        retryable: true,
      } satisfies Partial<AppError>;
    }

    throw {
      stage: "extracting",
      code: errorData.code || "pdf_parse_failed",
      message: errorData.code === "pdf_no_text_found" 
        ? "No embedded text found in PDF." 
        : "Failed to parse the PDF document.",
      retryable: errorData.code !== "pdf_no_text_found",
      ...(errorData.pageCount ? { pageCount: errorData.pageCount } : {}) // pass pageCount up for the fallback
    } as Partial<AppError> & { pageCount?: number };
  }

  const data = await response.json();
  
  return {
    ...data,
    charCount: data.text.length,
    wordCount: wordCount(data.text),
  };
}
