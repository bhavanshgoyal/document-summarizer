import { createWorker } from "tesseract.js";
import type { AppError, ExtractionResult } from "../types";

export async function extractImageText(
  file: File,
  onProgress: (pct: number) => void
): Promise<ExtractionResult> {
  const worker = await createWorker("eng", 1, {
    logger: (m) => { 
      if (m.status === "recognizing text") {
        onProgress(Math.round(m.progress * 100)); 
      }
    },
  });
  
  try {
    const { data } = await worker.recognize(file);
    if (!data.text || data.text.trim().length < 5) {
      throw { 
        stage: "extracting",
        code: "ocr_no_text_found",
        message: "Could not read any text from this image.",
        retryable: false
      } satisfies Partial<AppError>;
    }
    
    return {
      text: data.text,
      method: "ocr",
      ocrConfidence: data.confidence,
      charCount: data.text.length,
      wordCount: data.text.trim().split(/\s+/).length,
    };
  } catch (error: any) {
    if (error.code === "ocr_no_text_found") {
      throw error;
    }
    throw {
      stage: "extracting",
      code: "ocr_failed",
      message: "Failed to process image OCR.",
      retryable: true
    } satisfies Partial<AppError>;
  } finally {
    await worker.terminate();
  }
}
