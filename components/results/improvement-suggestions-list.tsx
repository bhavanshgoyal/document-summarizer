import { Lightbulb } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ImprovementSuggestionsListProps {
  suggestions: string[];
}

export function ImprovementSuggestionsList({ suggestions }: ImprovementSuggestionsListProps) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {suggestions.map((suggestion, i) => (
        <Card key={i} className="border-primary/20 shadow-sm overflow-hidden">
          <CardContent className="p-4 flex gap-3 items-start">
            <div className="size-6 shrink-0 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
              <span className="text-xs font-bold text-primary">{i + 1}</span>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-foreground">
              {suggestion}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
