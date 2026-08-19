import { CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface KeyPointsListProps {
  points: string[];
}

export function KeyPointsList({ points }: KeyPointsListProps) {
  if (!points || points.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {points.map((point, i) => (
        <Card key={i} className="border-accent/50 bg-accent/10 shadow-sm overflow-hidden">
          <CardContent className="p-4 flex gap-3 items-start">
            <CheckCircle className="size-5 text-accent-foreground shrink-0 mt-0.5" />
            <p className="text-sm sm:text-base leading-relaxed text-foreground">
              {point}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
