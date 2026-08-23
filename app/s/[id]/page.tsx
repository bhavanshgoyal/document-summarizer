import { getDocumentById } from "@/lib/db";
import { notFound } from "next/navigation";
import { ResultsTabs } from "@/components/results/results-tabs";
import { Download, FileText, Share2, Calendar } from "lucide-react";
import { formatBytes } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import type { SummaryResult } from "@/lib/types";
import { Metadata } from "next";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const doc = await getDocumentById(id);
  
  if (!doc) return { title: "Not Found" };
  
  return {
    title: `${doc.file_name} Summary`,
    description: doc.short_summary,
  };
}

export default async function SharePage({ params }: PageProps) {
  const { id } = await params;
  const doc = await getDocumentById(id);

  if (!doc) {
    notFound();
  }

  const summary: SummaryResult = {
    shortSummary: doc.short_summary,
    mediumSummary: doc.medium_summary,
    longSummary: doc.long_summary,
    keyPoints: doc.key_points as string[],
    improvementSuggestions: doc.improvement_suggestions as string[],
  };

  return (
    <div className="container max-w-screen-xl mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto mb-8 bg-card rounded-xl border p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-primary/10 text-primary rounded-xl shrink-0 mt-1">
              <FileText size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight mb-2 break-words">
                {doc.file_name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  {formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}
                </span>
                <span>•</span>
                <span>{formatBytes(doc.file_size)}</span>
                {doc.page_count && (
                  <>
                    <span>•</span>
                    <span>{doc.page_count} pages</span>
                  </>
                )}
                {doc.word_count && (
                  <>
                    <span>•</span>
                    <span>{doc.word_count.toLocaleString()} words</span>
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {doc.blob_url && (
              <a 
                href={doc.blob_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-full text-sm font-medium transition-colors shadow-sm"
              >
                <Download size={16} />
                Original File
              </a>
            )}
          </div>
        </div>
      </div>

      <ResultsTabs summary={summary} extraction={null} />
    </div>
  );
}
