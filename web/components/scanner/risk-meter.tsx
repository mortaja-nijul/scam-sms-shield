import type { Verdict } from "@/lib/types";
import { cn } from "@/lib/utils";

import { VERDICT_TONE } from "./verdict";

const FILL = { safe: "bg-safe", suspicious: "bg-suspicious", scam: "bg-scam" } as const;

// A bar split into the three bands the API uses: under 35 is Safe, 35 to 64
// is Suspicious and 65 or more is Scam.
export function RiskMeter({ score, verdict }: { score: number; verdict: Verdict }) {
  const tone = VERDICT_TONE[verdict];
  return (
    <div>
      <div
        role="meter"
        aria-label="Risk score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-valuetext={`${score} out of 100`}
        className="bg-panel-2 relative h-2.5 overflow-hidden rounded-full"
      >
        <div
          className={cn(
            "h-full origin-left rounded-full transition-[width] duration-700 ease-out",
            FILL[tone],
          )}
          style={{ width: `${Math.max(2, score)}%` }}
        />
        <span className="bg-background absolute inset-y-0 left-[35%] w-px" aria-hidden />
        <span className="bg-background absolute inset-y-0 left-[65%] w-px" aria-hidden />
      </div>
      <div className="text-muted mt-1.5 flex justify-between text-[11px]" aria-hidden>
        <span>Safe</span>
        <span className="pl-6">Suspicious</span>
        <span>Scam</span>
      </div>
    </div>
  );
}
