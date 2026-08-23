"use client";

import { useState } from "react";
import { SummaryResult, SummaryLength } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut } from "lucide-react";

interface SummaryPanelProps {
  summary: SummaryResult;
}

export function SummaryPanel({ summary }: SummaryPanelProps) {
  const [length, setLength] = useState<SummaryLength>("medium");
  const [fontSize, setFontSize] = useState(18);
  const [fontFamily, setFontFamily] = useState<"sans" | "serif" | "mono">("sans");

  const text = 
    length === "short" ? summary.shortSummary :
    length === "medium" ? summary.mediumSummary :
    summary.longSummary;

  const fontClass = 
    fontFamily === "serif" ? "font-serif" :
    fontFamily === "mono" ? "font-mono" :
    "font-sans";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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

        <div className="flex items-center gap-1 p-1 bg-muted rounded-full overflow-x-auto">


          <div className="flex items-center border-r border-border/50 pr-1 mr-1">
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-full ${fontFamily === 'sans' ? 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setFontFamily("sans")}
              title="Sans-serif font"
            >
              <span className="font-sans text-sm font-bold">Aa</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-full ${fontFamily === 'serif' ? 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setFontFamily("serif")}
              title="Serif font"
            >
              <span className="font-serif text-sm font-bold">Aa</span>
            </Button>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => setFontSize(s => Math.max(12, s - 2))}
            disabled={fontSize <= 12}
            title="Decrease font size"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs font-medium w-5 text-center tabular-nums text-muted-foreground">{fontSize}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => setFontSize(s => Math.min(32, s + 2))}
            disabled={fontSize >= 32}
            title="Increase font size"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div 
        className={`prose dark:prose-invert max-w-none outline-none ${fontClass}`}
        style={{ fontSize: `${fontSize}px`, lineHeight: 1.6 }}
      >
        {text.split("\n\n").map((paragraph, i) => (
          <p key={i} className="leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}
