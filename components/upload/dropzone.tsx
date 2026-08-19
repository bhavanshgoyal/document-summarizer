"use client";

import { useDropzone } from "react-dropzone";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from "@/lib/validation";

interface DropzoneProps {
  onFileAccepted: (file: File) => void;
  onRejected: (message: string) => void;
}

export function Dropzone({ onFileAccepted, onRejected }: DropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpeg", ".jpg"],
      "image/webp": [".webp"],
    },
    maxSize: MAX_FILE_SIZE_BYTES,
    maxFiles: 1,
    onDropAccepted: (files) => {
      onFileAccepted(files[0]);
    },
    onDropRejected: (rejections) => {
      const error = rejections[0]?.errors[0];
      if (error?.code === "file-too-large") {
        onRejected("File is too large. Maximum size is 15MB.");
      } else if (error?.code === "file-invalid-type") {
        onRejected("Unsupported file type. Please upload a PDF or an image.");
      } else {
        onRejected(error?.message || "Invalid file.");
      }
    },
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-2 border-dashed rounded-xl p-8 sm:p-12 flex flex-col items-center justify-center cursor-pointer transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[200px]",
        isDragActive
          ? "border-primary bg-accent/50 text-accent-foreground"
          : "border-border hover:border-primary/50 text-muted-foreground hover:bg-muted/50"
      )}
    >
      <input {...getInputProps()} />
      <div className="rounded-full bg-secondary p-4 mb-4">
        <UploadCloud className="size-8 text-primary" />
      </div>
      <p className="text-lg font-medium mb-1 text-foreground">
        {isDragActive ? "Drop your document here..." : "Drag & drop a document here"}
      </p>
      <p className="text-sm">
        or click to browse from your computer
      </p>
      <p className="text-xs text-muted-foreground mt-4">
        Supports PDF, PNG, JPEG, WEBP (up to 15MB)
      </p>
    </div>
  );
}
