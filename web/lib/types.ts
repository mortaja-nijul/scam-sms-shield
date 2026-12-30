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
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
