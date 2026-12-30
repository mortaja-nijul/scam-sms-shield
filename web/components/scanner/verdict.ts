import type { Verdict } from "@/lib/types";

export const VERDICT_TONE = {
  SAFE: "safe",
  SUSPICIOUS: "suspicious",
  SCAM: "scam",
} as const satisfies Record<Verdict, "safe" | "suspicious" | "scam">;

export const VERDICT_TEXT: Record<Verdict, string> = {
  SAFE: "Looks safe",
  SUSPICIOUS: "Suspicious",
  SCAM: "Likely a scam",
};
