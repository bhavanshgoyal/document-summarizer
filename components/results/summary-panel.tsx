"use client";

import { useState } from "react";
import { SummaryResult, SummaryLength } from "@/lib/types";
import { Button } from "@/components/ui/button";

interface SummaryPanelProps {
  summary: SummaryResult;
}

export function SummaryPanel({ summary }: SummaryPanelProps) {
  const [length, setLength] = useState<SummaryLength>("medium");

  const text = 
    length === "short" ? summary.shortSummary :
    length === "medium" ? summary.mediumSummary :
    summary.longSummary;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex p-1 bg-muted rounded-full self-start">
        {(["short", "medium", "long"] as const).map((l) => (
          <Button
            key={l}
            variant="ghost"
            size="sm"
            className={`rounded-full px-4 h-8 capitalize ${
              length === l 
                ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" 
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => setLength(l)}
          >
            {l}
          </Button>
        ))}
      </div>
      <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none">
        {text.split("\n\n").map((paragraph, i) => (
          <p key={i} className="leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}
