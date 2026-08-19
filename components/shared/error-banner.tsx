import { AlertCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AppError } from "@/lib/types";

interface ErrorBannerProps {
  error: AppError;
  onRetry?: () => void;
}

export function ErrorBanner({ error, onRetry }: ErrorBannerProps) {
  return (
    <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive-foreground">
      <AlertCircle className="size-5" />
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start w-full">
        <div className="flex flex-col gap-1">
          <AlertTitle className="text-base font-semibold">
            {error.stage === "validating" ? "Invalid file" :
             error.stage === "extracting" ? "Extraction failed" :
             "Summarization failed"}
          </AlertTitle>
          <AlertDescription className="text-sm leading-relaxed opacity-90">
            {error.message}
          </AlertDescription>
        </div>
        
        {error.retryable && onRetry && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRetry}
            className="shrink-0 bg-transparent border-destructive/30 hover:bg-destructive/20 hover:text-destructive-foreground"
          >
            <RefreshCw className="size-4 mr-2" />
            Try again
          </Button>
        )}
      </div>
    </Alert>
  );
}
