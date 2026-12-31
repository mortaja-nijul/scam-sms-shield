// Types for the /api/v1 responses. They follow backend/app/schemas/analyze.py.

export type Verdict = "SAFE" | "SUSPICIOUS" | "SCAM";
export type LanguageChoice = "auto" | "bangla" | "english" | "banglish";
export type ConfidenceLevel = "high" | "medium" | "low";
export type ModelLabel = "legitimate" | "promotional" | "suspicious" | "scam";

export interface Bilingual {
  en: string;
  bn: string;
}

export interface Reason {
  id: string;
  source: string;
  severity: string;
  weight: number;
  title: Bilingual;
  explanation: Bilingual;
  evidence: string[];
}

export interface Highlight {
  start: number;
  end: number;
  text: string;
  reason_id: string;
  severity: string;
}

export interface Category {
  id: string;
  en: string;
  bn: string;
}

export interface Helpline {
  id: string;
  name: string;
  name_bn: string;
  number: string;
}

export interface Link {
  url: string;
  host: string;
  kind: string;
  official: boolean;
  reason_id: string | null;
}

export interface AnalyzeResult {
  verdict: Verdict;
  verdict_label: Bilingual;
  risk_score: number;
  confidence: { level: ConfidenceLevel; note: Bilingual };
  category: Category;
  language: Category;
  reasons: Reason[];
  highlights: Highlight[];
  links: Link[];
  advice: { en: string[]; bn: string[] };
  helplines: Helpline[];
  layers: {
    ml: {
      model: string;
      scam_probability: number;
      scam_threshold: number;
      label: ModelLabel;
      probabilities: Record<string, number>;
      scam_type: string;
    };
    rules: { score: number; fired: string[]; safety_signals: string[] };
    llm: { used?: boolean; [key: string]: unknown };
  };
  privacy: Bilingual;
  disclaimer: Bilingual;
  engine_version: string;
  processing_ms: number;
  saved: boolean;
  scan_id: string | null;
}

export interface HistoryItem {
  id: string;
  created_at: string;
  masked_text: string;
  verdict: Verdict;
  risk_score: number;
  confidence: ConfidenceLevel;
  category: string;
  language: string;
  reasons: { id: string; source: string; severity: string; title: string; title_bn?: string | null }[];
  link_count: number;
}

export interface HistoryPage {
  items: HistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface Statistics {
  scope: "mine" | "all";
  total: number;
  verdicts: Record<Verdict, number>;
  average_risk: number;
  languages: Record<"bangla" | "english" | "banglish", number>;
  categories: { id: string; count: number }[];
  risk_distribution: { from: number; to: number; count: number }[];
  daily: { date: string; total: number; flagged: number }[];
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
