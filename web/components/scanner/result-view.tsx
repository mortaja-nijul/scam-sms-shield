import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Link2,
  ListChecks,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { Helplines } from "@/components/helplines";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalyzeResult, Reason } from "@/lib/types";
import { cn } from "@/lib/utils";

import { HighlightedMessage } from "./highlighted-message";
import { RiskMeter } from "./risk-meter";
import { VERDICT_TEXT, VERDICT_TONE } from "./verdict";

const VERDICT_ICON = { SAFE: ShieldCheck, SUSPICIOUS: AlertTriangle, SCAM: ShieldAlert } as const;
const SCORE_TEXT = { safe: "text-safe", suspicious: "text-suspicious", scam: "text-scam" } as const;
const CONFIDENCE_TEXT = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
} as const;
const LINK_KIND: Record<string, string> = {
  official: "Official site",
  unknown: "Unknown site",
  insecure: "Not secure (http)",
  cheap_tld: "Cheap domain",
  shortener: "Link shortener",
  lookalike: "Look-alike of a real brand",
  ip: "Raw IP address",
  apk: "App download (APK)",
};

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function ReasonItem({ reason }: { reason: Reason }) {
  const safe = reason.severity === "safe";
  return (
    <li className="border-border bg-panel-2/60 rounded-lg border p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        {safe ? (
          <CheckCircle2 className="text-safe size-4" aria-hidden />
        ) : (
          <AlertTriangle
            className={cn("size-4", reason.severity === "high" ? "text-scam" : "text-suspicious")}
            aria-hidden
          />
        )}
        <span className="font-medium">{reason.title.en}</span>
        <Badge tone={reason.source === "ml" ? "brand" : "neutral"}>
          {reason.source === "ml" ? "ML model" : reason.source === "llm" ? "LLM" : "Security rule"}
        </Badge>
      </div>
      <p className="text-muted mt-1.5 text-sm">{reason.explanation.en}</p>
      <p lang="bn" className="text-muted mt-1 text-sm">
        {reason.explanation.bn}
      </p>
      {reason.evidence.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1.5">
          {reason.evidence.map((item) => (
            <code key={item} className="bg-background rounded px-1.5 py-0.5 font-mono text-xs break-all">
              {item}
            </code>
          ))}
        </p>
      )}
    </li>
  );
}

export function ResultView({ result, message }: { result: AnalyzeResult; message: string }) {
  const tone = VERDICT_TONE[result.verdict];
  const Icon = VERDICT_ICON[result.verdict];
  const warnings = result.reasons.filter((r) => r.severity !== "safe");
  const reassurances = result.reasons.filter((r) => r.severity === "safe");
  const ml = result.layers.ml;

  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      <Card
        className={cn(
          "border-l-4",
          { safe: "border-l-safe", suspicious: "border-l-suspicious", scam: "border-l-scam" }[tone],
        )}
      >
        <CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Icon className={cn("size-9 shrink-0", SCORE_TEXT[tone])} aria-hidden />
              <div>
                <h2 className="text-xl font-semibold">{VERDICT_TEXT[result.verdict]}</h2>
                <p lang="bn" className="text-muted text-sm">
                  {result.verdict_label.bn}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={cn("font-mono text-3xl leading-none font-semibold", SCORE_TEXT[tone])}>
                {result.risk_score}
                <span className="text-muted text-base">/100</span>
              </p>
              <p className="text-muted mt-1 text-xs">Risk score</p>
            </div>
          </div>
          <RiskMeter score={result.risk_score} verdict={result.verdict} />
          <div className="flex flex-wrap gap-2">
            <Badge tone={tone}>{result.category.en}</Badge>
            <Badge>{result.language.en}</Badge>
            <Badge tone="brand">{CONFIDENCE_TEXT[result.confidence.level]}</Badge>
          </div>
          <p className="text-muted text-sm">{result.confidence.note.en}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What triggered it</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <HighlightedMessage text={message} highlights={result.highlights} />
          {warnings.length === 0 && reassurances.length === 0 ? (
            <p className="text-muted text-sm">No warning signs were found in this message.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {[...warnings, ...reassurances].map((reason) => (
                <ReasonItem key={reason.id} reason={reason} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {result.links.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="text-brand size-4" aria-hidden />
              Links in the message
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {result.links.map((link) => (
                <li
                  key={link.url}
                  className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
                >
                  <code className="font-mono text-sm break-all">{link.url}</code>
                  <Badge tone={link.official ? "safe" : "scam"}>{LINK_KIND[link.kind] ?? link.kind}</Badge>
                </li>
              ))}
            </ul>
            <p className="text-muted mt-2 text-xs">Links are read as text only. They are never opened.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="text-brand size-4" aria-hidden />
            What to do
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {result.advice.en.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul lang="bn" className="text-muted list-disc space-y-1.5 pl-5 text-sm">
            {result.advice.bn.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Helplines items={result.helplines} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BrainCircuit className="text-brand size-4" aria-hidden />
            How the score was made
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium">Machine learning model</p>
            <p className="text-muted">
              Reads the message as <span className="text-foreground font-medium">{ml.label}</span>. Scam
              chance {percent(ml.scam_probability)} (it calls Scam from {percent(ml.scam_threshold)}).
            </p>
            <dl className="mt-2 space-y-1">
              {Object.entries(ml.probabilities)
                .sort((a, b) => b[1] - a[1])
                .map(([label, value]) => (
                  <div key={label} className="flex items-center gap-2">
                    <dt className="text-muted w-24 shrink-0 text-xs capitalize">{label}</dt>
                    <dd className="bg-panel-2 h-1.5 flex-1 overflow-hidden rounded-full">
                      <div className="bg-brand h-full rounded-full" style={{ width: percent(value) }} />
                    </dd>
                    <dd className="w-10 text-right font-mono text-xs">{percent(value)}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <div>
            <p className="font-medium">Security rules</p>
            <p className="text-muted">
              {result.layers.rules.fired.length === 0
                ? "No rule matched."
                : `${result.layers.rules.fired.length} rule${result.layers.rules.fired.length > 1 ? "s" : ""} matched, rule score ${percent(result.layers.rules.score)}.`}
              {result.layers.rules.safety_signals.length > 0 &&
                ` ${result.layers.rules.safety_signals.length} sign${result.layers.rules.safety_signals.length > 1 ? "s" : ""} of a genuine notice.`}
            </p>
            <p className="text-muted mt-2 text-xs">
              Checked in {Math.round(result.processing_ms)} ms by engine {result.engine_version}.
            </p>
          </div>
        </CardContent>
      </Card>

      <p className="text-muted text-xs">
        {result.disclaimer.en} {result.privacy.en}
      </p>
    </div>
  );
}
