import type { Bilingual, Verdict } from "@/lib/types";

export const VERDICT_TONE = {
  SAFE: "safe",
  SUSPICIOUS: "suspicious",
  SCAM: "scam",
} as const satisfies Record<Verdict, "safe" | "suspicious" | "scam">;

export const VERDICT_TEXT: Record<Verdict, Bilingual> = {
  SAFE: { en: "Looks safe", bn: "নিরাপদ মনে হচ্ছে" },
  SUSPICIOUS: { en: "Suspicious", bn: "সন্দেহজনক" },
  SCAM: { en: "Likely a scam", bn: "সম্ভবত প্রতারণা" },
};
