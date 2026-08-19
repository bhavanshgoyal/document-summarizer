import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PipelineStage } from "@/lib/types";

interface StageIndicatorProps {
  stage: PipelineStage;
}

export function StageIndicator({ stage }: StageIndicatorProps) {
  if (stage === "idle" || stage === "validating") return null;

  const steps = [
    {
      id: "upload",
      label: "Upload",
      status: (stage === "extracting" || stage === "summarizing" || stage === "done") ? "done" : (stage === "error" ? "error" : "active"),
    },
    {
      id: "extract",
      label: "Extract",
      status: stage === "extracting" ? "active" : (stage === "summarizing" || stage === "done" ? "done" : (stage === "error" ? "error" : "idle")),
    },
    {
      id: "summarize",
      label: "Summarize",
      status: stage === "summarizing" ? "active" : (stage === "done" ? "done" : (stage === "error" ? "error" : "idle")),
    },
  ];

  // If stage is error, mark the active or next steps as error as well
  if (stage === "error") {
    const errorIndex = steps.findIndex(s => s.status === "error");
    if (errorIndex === -1) {
      const activeIndex = steps.findIndex(s => s.status === "active");
      if (activeIndex !== -1) {
        steps[activeIndex].status = "error";
      } else {
        steps[0].status = "error";
      }
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto mb-8 px-4 sm:px-0">
      <div className="flex items-center justify-between relative">
        {/* Background connecting line */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-border -z-10 hidden sm:block" />
        
        {steps.map((step, index) => (
          <div key={step.id} className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 bg-background sm:pr-4">
            <div className="relative flex items-center justify-center bg-background">
              {step.status === "done" && (
                <CheckCircle2 className="size-6 text-primary" />
              )}
              {step.status === "active" && (
                <Loader2 className="size-6 text-primary animate-spin" />
              )}
              {step.status === "error" && (
                <XCircle className="size-6 text-destructive" />
              )}
              {step.status === "idle" && (
                <Circle className="size-6 text-muted-foreground" />
              )}
            </div>
            <span
              className={cn(
                "hidden sm:inline-block text-sm font-medium",
                step.status === "active" ? "text-primary" : 
                step.status === "done" ? "text-foreground" :
                step.status === "error" ? "text-destructive" :
                "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
