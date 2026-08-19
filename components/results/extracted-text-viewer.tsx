"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ExtractionResult } from "@/lib/types";

interface ExtractedTextViewerProps {
  extraction: ExtractionResult;
}

export function ExtractedTextViewer({ extraction }: ExtractedTextViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(extraction.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text", err);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
          <span>{extraction.wordCount.toLocaleString()} words</span>
          <span>•</span>
          <span>
            {extraction.method === "pdf-parse" ? "PDF Text" : 
             extraction.method === "ocr" ? "Image OCR" : 
             "Scanned PDF OCR"}
          </span>
          {extraction.pageCount && (
            <>
              <span>•</span>
              <span>{extraction.pageCount} pages</span>
            </>
          )}
          {extraction.ocrConfidence !== undefined && (
            <>
              <span>•</span>
              <span>{extraction.ocrConfidence}% confidence</span>
            </>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? (
            <Check className="size-4 mr-2 text-primary" />
          ) : (
            <Copy className="size-4 mr-2" />
          )}
          {copied ? "Copied!" : "Copy text"}
        </Button>
      </div>

      <Card className="max-h-[500px] overflow-y-auto bg-muted/30 p-6 border-border shadow-inner">
        <pre className="font-serif text-sm sm:text-base leading-relaxed whitespace-pre-wrap break-words text-foreground">
          {extraction.text}
        </pre>
      </Card>
    </div>
  );
}
