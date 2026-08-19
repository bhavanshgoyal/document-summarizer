import { FileText, Image as ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatBytes } from "@/lib/utils";
import { fileKind } from "@/lib/validation";

interface FilePreviewCardProps {
  file: File;
  onRemove: () => void;
  onSubmit: () => void;
  isProcessing?: boolean;
}

export function FilePreviewCard({ file, onRemove, onSubmit, isProcessing }: FilePreviewCardProps) {
  const kind = fileKind(file);
  const Icon = kind === "pdf" ? FileText : ImageIcon;

  return (
    <Card className="overflow-hidden border-primary/20 shadow-md">
      <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-4 sm:justify-between">
        <div className="flex items-center gap-4 min-w-0 flex-1 w-full">
          <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Icon className="size-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium truncate" title={file.name}>
              {file.name}
            </p>
            <p className="text-sm text-muted-foreground font-mono">
              {formatBytes(file.size)} • {kind.toUpperCase()}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 mt-4 sm:mt-0">
          <Button 
            variant="secondary" 
            onClick={onRemove}
            disabled={isProcessing}
            className="flex-1 sm:flex-none"
          >
            <X className="size-4 mr-2" />
            Remove
          </Button>
          <Button 
            onClick={onSubmit}
            disabled={isProcessing}
            className="flex-1 sm:flex-none bg-primary text-primary-foreground hover:opacity-90"
          >
            {isProcessing ? "Processing..." : "Generate Summary"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
