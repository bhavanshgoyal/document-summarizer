"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SummaryPanel } from "./summary-panel";
import { KeyPointsList } from "./key-points-list";
import { ImprovementSuggestionsList } from "./improvement-suggestions-list";
import { ExtractedTextViewer } from "./extracted-text-viewer";
import type { SummaryResult, ExtractionResult } from "@/lib/types";
import { useState, useEffect } from "react";

interface ResultsTabsProps {
  summary: SummaryResult | null;
  extraction: ExtractionResult | null;
  documentId?: string | null;
}

export function ResultsTabs({ summary, extraction, documentId }: ResultsTabsProps) {
  const [activeTab, setActiveTab] = useState<string>("source");

  useEffect(() => {
    if (summary) {
      setActiveTab("summary");
    } else if (extraction) {
      setActiveTab("source");
    }
  }, [summary, extraction]);

  if (!extraction && !summary) return null;

  return (
    <div className="w-full max-w-4xl mx-auto mt-8">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex w-full overflow-x-auto mb-8 bg-muted/50 p-1 justify-start sm:grid sm:grid-cols-4 whitespace-nowrap scrollbar-hide">
          <TabsTrigger value="summary" disabled={!summary}>Summary</TabsTrigger>
          <TabsTrigger value="key-points" disabled={!summary}>Key Points</TabsTrigger>
          <TabsTrigger value="suggestions" disabled={!summary}>Suggestions</TabsTrigger>
          <TabsTrigger value="source" disabled={!extraction}>Source Text</TabsTrigger>
        </TabsList>

        {summary && (
          <>
            <TabsContent value="summary" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
              <SummaryPanel summary={summary} documentId={documentId} />
            </TabsContent>

            <TabsContent value="key-points" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
              <KeyPointsList points={summary.keyPoints} />
            </TabsContent>

            <TabsContent value="suggestions" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
              <ImprovementSuggestionsList suggestions={summary.improvementSuggestions} />
            </TabsContent>
          </>
        )}

        {extraction && (
          <TabsContent value="source" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
            <ExtractedTextViewer extraction={extraction} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
