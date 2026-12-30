import type { HistoryItem, Statistics } from "@/lib/types";

export const HISTORY_ITEMS: HistoryItem[] = [
  {
    id: "a1",
    created_at: "2026-12-30T08:00:00Z",
    masked_text: "URGENT: send the OTP [code] to [phone] now: http://bkash-kyc.xyz/[path]",
    verdict: "SCAM",
    risk_score: 94,
    confidence: "high",
    category: "otp_theft",
    language: "english",
    reasons: [{ id: "otp_request", source: "rules", severity: "high", title: "Asks for your OTP or PIN" }],
    link_count: 1,
  },
  {
    id: "b2",
    created_at: "2026-12-30T07:00:00Z",
    masked_text: "Your bKash verification code is [code]. Never share this code with anyone.",
    verdict: "SAFE",
    risk_score: 0,
    confidence: "high",
    category: "legitimate",
    language: "english",
    reasons: [],
    link_count: 0,
  },
];

export function makeStats(overrides: Partial<Statistics> = {}): Statistics {
  return {
    scope: "mine",
    total: 3,
    verdicts: { SAFE: 1, SUSPICIOUS: 0, SCAM: 2 },
    average_risk: 62.3,
    languages: { bangla: 1, english: 2, banglish: 0 },
    categories: [
      { id: "otp_theft", count: 1 },
      { id: "fake_prize", count: 1 },
    ],
    risk_distribution: Array.from({ length: 10 }, (_, i) => ({
      from: i * 10,
      to: i === 9 ? 100 : i * 10 + 9,
      count: i === 0 ? 1 : i === 9 ? 2 : 0,
    })),
    daily: Array.from({ length: 14 }, (_, i) => ({
      date: `2026-12-${String(17 + i).padStart(2, "0")}`,
      total: i === 13 ? 3 : 0,
      flagged: i === 13 ? 2 : 0,
    })),
    ...overrides,
  };
}
