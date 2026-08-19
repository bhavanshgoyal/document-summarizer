import { AppError, FileKind } from "./types";

export const ACCEPTED_MIME_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB

export function validateFile(file: File): AppError | null {
  if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
    return {
      stage: "validating",
      code: "unsupported_file_type",
      message: "Unsupported file type. Please upload a PDF or an image (PNG, JPEG, WEBP).",
      retryable: false,
    };
  }
  
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      stage: "validating",
      code: "file_too_large",
      message: "File is too large. Maximum size is 15MB.",
      retryable: false,
    };
  }

  return null;
}

export function fileKind(file: File): FileKind {
  return file.type === "application/pdf" ? "pdf" : "image";
}
