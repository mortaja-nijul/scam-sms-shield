"use client";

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
import { L } from "@/components/l";
import { useLang } from "@/components/lang-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type Lang, pick } from "@/lib/i18n";
import type { AnalyzeResult, Bilingual, Reason } from "@/lib/types";
import { cn } from "@/lib/utils";

import { HighlightedMessage } from "./highlighted-message";
import { RiskMeter } from "./risk-meter";
import { SaveImage } from "./save-image";
import { VERDICT_TEXT, VERDICT_TONE } from "./verdict";

const VERDICT_ICON = { SAFE: ShieldCheck, SUSPICIOUS: AlertTriangle, SCAM: ShieldAlert } as const;
const SCORE_TEXT = { safe: "text-safe", suspicious: "text-suspicious", scam: "text-scam" } as const;
const CONFIDENCE_TEXT: Record<string, Bilingual> = {
  high: { en: "High confidence", bn: "উচ্চ আস্থা" },
  medium: { en: "Medium confidence", bn: "মাঝারি আস্থা" },
  low: { en: "Low confidence", bn: "কম আস্থা" },
};
const LINK_KIND: Record<string, Bilingual> = {
  official: { en: "Official site", bn: "অফিসিয়াল সাইট" },
  unknown: { en: "Unknown site", bn: "অচেনা সাইট" },
  insecure: { en: "Not secure (http)", bn: "নিরাপদ নয় (http)" },
  cheap_tld: { en: "Cheap domain", bn: "সস্তা ডোমেইন" },
  shortener: { en: "Link shortener", bn: "লিংক শর্টেনার" },
  lookalike: { en: "Look-alike of a real brand", bn: "আসল ব্র্যান্ডের নকল নাম" },
  ip: { en: "Raw IP address", bn: "শুধু আইপি ঠিকানা" },
  apk: { en: "App download (APK)", bn: "অ্যাপ ডাউনলোড (APK)" },
};
const MODEL_LABEL: Record<string, Bilingual> = {
  legitimate: { en: "legitimate", bn: "বৈধ" },
  promotional: { en: "promotional", bn: "প্রচারমূলক" },
  suspicious: { en: "suspicious", bn: "সন্দেহজনক" },
  scam: { en: "scam", bn: "প্রতারণা" },
};

function other(lang: Lang): Lang {
  return lang === "bn" ? "en" : "bn";
}

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function ReasonItem({ reason, lang }: { reason: Reason; lang: Lang }) {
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
        <span className="font-medium" lang={lang}>
          {reason.title[lang]}
        </span>
        <Badge tone={reason.source === "ml" ? "brand" : "neutral"}>
          {reason.source === "ml" ? (
            <L en="ML model" bn="এমএল মডেল" />
          ) : reason.source === "llm" ? (
            "LLM"
          ) : (
            <L en="Security rule" bn="নিরাপত্তা নিয়ম" />
          )}
        </Badge>
      </div>
      <p className="text-muted mt-1.5 text-sm" lang={lang}>
        {reason.explanation[lang]}
      </p>
      <p lang={other(lang)} className="text-muted mt-1 text-sm">
        {reason.explanation[other(lang)]}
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
  const lang = useLang();
  const rules = result.layers.rules;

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
                <h2 className="text-xl font-semibold">
                  <L en={VERDICT_TEXT[result.verdict].en} bn={VERDICT_TEXT[result.verdict].bn} />
                </h2>
                <p lang={other(lang)} className="text-muted text-sm">
                  {result.verdict_label[other(lang)]}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={cn("font-mono text-3xl leading-none font-semibold", SCORE_TEXT[tone])}>
                {result.risk_score}
                <span className="text-muted text-base">/100</span>
              </p>
              <p className="text-muted mt-1 text-xs">
                <L en="Risk score" bn="ঝুঁকির মাত্রা" />
              </p>
            </div>
          </div>
          <RiskMeter
            score={result.risk_score}
            verdict={result.verdict}
            label={pick(lang, "Risk score", "ঝুঁকির মাত্রা")}
            valueText={pick(lang, `${result.risk_score} out of 100`, `১০০ এর মধ্যে ${result.risk_score}`)}
          />
          <div className="flex flex-wrap gap-2">
            <Badge tone={tone}>
              <L en={result.category.en} bn={result.category.bn} />
            </Badge>
            <Badge>
              <L en={result.language.en} bn={result.language.bn} />
            </Badge>
            <Badge tone="brand">
              <L
                en={CONFIDENCE_TEXT[result.confidence.level].en}
                bn={CONFIDENCE_TEXT[result.confidence.level].bn}
              />
            </Badge>
          </div>
          <p className="text-muted text-sm">
            <L en={result.confidence.note.en} bn={result.confidence.note.bn} />
          </p>
          <SaveImage result={result} message={message} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <L en="What triggered it" bn="যে কারণে এই ফলাফল" />
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <HighlightedMessage text={message} highlights={result.highlights} />
          {warnings.length === 0 && reassurances.length === 0 ? (
            <p className="text-muted text-sm">
              <L
                en="No warning signs were found in this message."
                bn="এই মেসেজে কোনো সতর্কতার লক্ষণ পাওয়া যায়নি।"
              />
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {[...warnings, ...reassurances].map((reason) => (
                <ReasonItem key={reason.id} reason={reason} lang={lang} />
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
              <L en="Links in the message" bn="মেসেজের লিংক" />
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
                  <Badge tone={link.official ? "safe" : "scam"}>
                    {LINK_KIND[link.kind] ? (
                      <L en={LINK_KIND[link.kind].en} bn={LINK_KIND[link.kind].bn} />
                    ) : (
                      link.kind
                    )}
                  </Badge>
                </li>
              ))}
            </ul>
            <p className="text-muted mt-2 text-xs">
              <L
                en="Links are read as text only. They are never opened."
                bn="লিংক শুধু লেখা হিসেবে পড়া হয়। কখনো খোলা হয় না।"
              />
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="text-brand size-4" aria-hidden />
            <L en="What to do" bn="কী করবেন" />
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul lang={lang} className="list-disc space-y-1.5 pl-5 text-sm">
            {result.advice[lang].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul lang={other(lang)} className="text-muted list-disc space-y-1.5 pl-5 text-sm">
            {result.advice[other(lang)].map((line) => (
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
            <L en="How the score was made" bn="ঝুঁকির মাত্রা যেভাবে তৈরি হলো" />
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium">
              <L en="Machine learning model" bn="মেশিন লার্নিং মডেল" />
            </p>
            <p className="text-muted">
              <L
                en={
                  <>
                    Reads the message as{" "}
                    <span className="text-foreground font-medium">
                      {MODEL_LABEL[ml.label]?.en ?? ml.label}
                    </span>
                    . Scam chance {percent(ml.scam_probability)} (it calls Scam from{" "}
                    {percent(ml.scam_threshold)}).
                  </>
                }
                bn={
                  <>
                    মেসেজটিকে পড়ছে{" "}
                    <span className="text-foreground font-medium">
                      {MODEL_LABEL[ml.label]?.bn ?? ml.label}
                    </span>{" "}
                    হিসেবে। প্রতারণার সম্ভাবনা {percent(ml.scam_probability)} ({percent(ml.scam_threshold)} থেকে
                    প্রতারণা ধরা হয়)।
                  </>
                }
              />
            </p>
            <dl className="mt-2 space-y-1">
              {Object.entries(ml.probabilities)
                .sort((a, b) => b[1] - a[1])
                .map(([label, value]) => (
                  <div key={label} className="flex items-center gap-2">
                    <dt className="text-muted w-24 shrink-0 text-xs capitalize">
                      {MODEL_LABEL[label] ? (
                        <L en={MODEL_LABEL[label].en} bn={MODEL_LABEL[label].bn} />
                      ) : (
                        label
                      )}
                    </dt>
                    <dd className="bg-panel-2 h-1.5 flex-1 overflow-hidden rounded-full">
                      <div className="bg-brand h-full rounded-full" style={{ width: percent(value) }} />
                    </dd>
                    <dd className="w-10 text-right font-mono text-xs">{percent(value)}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <div>
            <p className="font-medium">
              <L en="Security rules" bn="নিরাপত্তা নিয়ম" />
            </p>
            <p className="text-muted">
              <L
                en={
                  (rules.fired.length === 0
                    ? "No rule matched."
                    : `${rules.fired.length} rule${rules.fired.length > 1 ? "s" : ""} matched, rule score ${percent(rules.score)}.`) +
                  (rules.safety_signals.length > 0
                    ? ` ${rules.safety_signals.length} sign${rules.safety_signals.length > 1 ? "s" : ""} of a genuine notice.`
                    : "")
                }
                bn={
                  (rules.fired.length === 0
                    ? "কোনো নিয়ম মেলেনি।"
                    : `${rules.fired.length}টি নিয়ম মিলেছে, নিয়মের স্কোর ${percent(rules.score)}।`) +
                  (rules.safety_signals.length > 0
                    ? ` আসল নোটিশের ${rules.safety_signals.length}টি লক্ষণ আছে।`
                    : "")
                }
              />
            </p>
            <p className="text-muted mt-2 text-xs">
              <L
                en={`Checked in ${Math.round(result.processing_ms)} ms by engine ${result.engine_version}.`}
                bn={`ইঞ্জিন ${result.engine_version} দিয়ে ${Math.round(result.processing_ms)} মিলিসেকেন্ডে যাচাই হয়েছে।`}
              />
            </p>
          </div>
        </CardContent>
      </Card>

      <p className="text-muted text-xs">
        <L
          en={`${result.disclaimer.en} ${result.privacy.en}`}
          bn={`${result.disclaimer.bn} ${result.privacy.bn}`}
        />
      </p>
    </div>
  );
}
