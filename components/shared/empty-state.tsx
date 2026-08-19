import { FileText, Image as ImageIcon, Sparkles } from "lucide-react";

export function EmptyState() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-border/50">
      <div className="flex flex-col items-center text-center p-4">
        <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
          <FileText className="size-5 text-primary" />
        </div>
        <h3 className="font-medium mb-1 text-foreground">Upload any PDF</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Research papers, contracts, or reports. Text is extracted automatically.
        </p>
      </div>

      <div className="flex flex-col items-center text-center p-4">
        <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
          <ImageIcon className="size-5 text-primary" />
        </div>
        <h3 className="font-medium mb-1 text-foreground">Works on Scans</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Snap a photo of a document or upload a scanned PDF. We'll read the text using OCR.
        </p>
      </div>

      <div className="flex flex-col items-center text-center p-4">
        <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
          <Sparkles className="size-5 text-primary" />
        </div>
        <h3 className="font-medium mb-1 text-foreground">Get Insights</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Instantly receive multi-length summaries, key takeaways, and actionable feedback.
        </p>
      </div>
    </div>
  );
}
