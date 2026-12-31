import { splitByHighlights } from "@/lib/highlight";
import type { Highlight } from "@/lib/types";
import { cn } from "@/lib/utils";

const MARK = {
  high: "bg-scam/20 text-foreground decoration-scam",
  medium: "bg-suspicious/20 text-foreground decoration-suspicious",
  low: "bg-brand/15 text-foreground decoration-brand",
} as const;

export function HighlightedMessage({ text, highlights }: { text: string; highlights: Highlight[] }) {
  const segments = splitByHighlights(text, highlights);
  return (
    <p className="border-border bg-background rounded-lg border p-3.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={index}
            title={segment.highlight.reason_id.replaceAll("_", " ")}
            className={cn(
              "rounded-sm px-0.5 underline decoration-2 underline-offset-4",
              MARK[segment.highlight.severity as keyof typeof MARK] ?? MARK.medium,
            )}
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </p>
  );
}
