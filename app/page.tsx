"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dropzone } from "@/components/upload/dropzone";
import { FilePreviewCard } from "@/components/upload/file-preview-card";
import { StageIndicator } from "@/components/pipeline/stage-indicator";
import { ResultsTabs } from "@/components/results/results-tabs";
import { useDocumentPipeline } from "@/hooks/use-document-pipeline";
// Placeholder for shared components to be built in Phase 6
import { ErrorBanner } from "@/components/shared/error-banner";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

export default function Home() {
  const {
    state,
    selectFile,
    removeFile,
    startPipeline,
    reset,
    retry,
  } = useDocumentPipeline();

  const hasResult = state.extraction !== null || state.summary !== null;
  const isProcessing = state.stage === "extracting" || state.stage === "summarizing";

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-5xl">
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
          Understand documents in seconds
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Upload any PDF or scanned image. Get multi-length summaries, key takeaways, and actionable feedback instantly.
        </p>
      </div>

      <StageIndicator stage={state.stage} />

      {state.error && (
        <div className="max-w-2xl mx-auto mb-8">
          <ErrorBanner error={state.error} onRetry={retry} />
        </div>
      )}

      {!hasResult && state.stage !== "error" && (
        <div className="max-w-2xl mx-auto mb-12">
          {!state.file ? (
            <div className="space-y-6">
              <Dropzone
                onFileAccepted={selectFile}
                onRejected={(msg) => selectFile(null, msg)}
              />
              <EmptyState />
            </div>
          ) : (
            <FilePreviewCard
              file={state.file}
              onRemove={removeFile}
              onSubmit={startPipeline}
              isProcessing={isProcessing}
            />
          )}
        </div>
      )}

      {isProcessing && !hasResult && state.stage === "extracting" && (
        <div className="max-w-2xl mx-auto mt-12 text-center space-y-4">
          <p className="text-muted-foreground font-medium animate-pulse" aria-live="polite">
            {state.extractionCaption || "Extracting text..."}
          </p>
          {state.ocrProgress > 0 && (
            <div className="space-y-2">
              <Progress value={state.ocrProgress} className="h-2 w-full max-w-md mx-auto" />
              <p className="text-xs text-muted-foreground font-mono">{state.ocrProgress}%</p>
            </div>
          )}
          <Skeleton className="h-[400px] w-full rounded-xl bg-muted/50" />
        </div>
      )}

      {hasResult && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <Button variant="outline" onClick={reset} disabled={isProcessing}>
              <RefreshCw className="mr-2 size-4" />
              Summarize another document
            </Button>
          </div>

          {state.extractionNotice && (
            <div className="bg-accent/20 text-accent-foreground px-4 py-3 rounded-lg text-sm flex items-center justify-center border border-accent/30">
              <span className="font-medium">{state.extractionNotice}</span>
            </div>
          )}

          <ResultsTabs summary={state.summary} extraction={state.extraction} />
        </div>
      )}
    </div>
  );
}
