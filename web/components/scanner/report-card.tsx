import { type CSSProperties, forwardRef } from "react";

import { Logo } from "@/components/logo";
import { dateLocale, type Lang, pick } from "@/lib/i18n";
import type { AnalyzeResult } from "@/lib/types";

import { VERDICT_TEXT } from "./verdict";

// Fixed colours from the dark theme, so the picture looks the same whatever
// theme the page is in.
const C = {
  background: "#0b1220",
  panel: "#111827",
  panel2: "#172033",
  border: "#1f2937",
  text: "#e5e7eb",
  muted: "#9ca3af",
  brand: "#22d3ee",
};
const VERDICT_COLOR = { SAFE: "#22c55e", SUSPICIOUS: "#f59e0b", SCAM: "#f26463" } as const;

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

function clip(text: string, max: number) {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : text;
}

/** A 1080 x 1350 report, a good size for Facebook and WhatsApp, drawn to a PNG. */
export const ReportCard = forwardRef<
  HTMLDivElement,
  { result: AnalyzeResult; message: string; lang: Lang; date?: Date }
>(function ReportCard({ result, message, lang, date = new Date() }, ref) {
  const color = VERDICT_COLOR[result.verdict];
  const warnings = result.reasons.filter((r) => r.severity !== "safe");
  const shown = (warnings.length ? warnings : result.reasons).slice(0, 3);
  const font =
    lang === "bn"
      ? '"Hind Siliguri", "Inter Variable", sans-serif'
      : '"Inter Variable", "Hind Siliguri", sans-serif';
  const day = new Intl.DateTimeFormat(dateLocale(lang), {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return (
    <div
      ref={ref}
      lang={lang}
      data-testid="report-card"
      style={
        {
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          padding: 72,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 36,
          background: C.background,
          color: C.text,
          fontFamily: font,
          backgroundImage: `linear-gradient(to right, ${C.border}66 1px, transparent 1px), linear-gradient(to bottom, ${C.border}66 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
          "--brand": C.brand,
          "--background": C.background,
        } as CSSProperties
      }
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Logo className="size-[72px]" />
        <div>
          <div style={{ fontSize: 40, fontWeight: 600 }}>
            {pick(lang, "Scam SMS Shield", "স্ক্যাম এসএমএস শিল্ড")}
          </div>
          <div style={{ fontSize: 26, color: C.muted }}>
            {pick(lang, "SMS check", "এসএমএস যাচাই")} · {day}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 40,
          padding: 44,
          borderRadius: 32,
          background: C.panel,
          border: `3px solid ${color}`,
        }}
      >
        <div
          style={{
            fontSize: 150,
            fontWeight: 700,
            lineHeight: 1,
            color,
            fontFamily: '"Inter Variable", sans-serif',
          }}
        >
          {result.risk_score}
          <span style={{ fontSize: 56, color: C.muted }}>/100</span>
        </div>
        <div>
          <div
            style={{
              display: "inline-block",
              padding: "10px 26px",
              borderRadius: 999,
              background: color,
              color: C.background,
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            {VERDICT_TEXT[result.verdict][lang]}
          </div>
          <div style={{ marginTop: 18, fontSize: 34, fontWeight: 600 }}>{result.category[lang]}</div>
          <div style={{ marginTop: 6, fontSize: 26, color: C.muted }}>
            {pick(lang, "Language", "ভাষা")}: {result.language[lang]}
          </div>
        </div>
      </div>

      <div
        style={{
          maxHeight: 230,
          overflow: "hidden",
          padding: "28px 36px",
          borderRadius: 24,
          background: C.panel2,
          fontSize: 28,
          lineHeight: 1.5,
          color: C.text,
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        “{clip(message, 220)}”
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {shown.map((reason) => (
          <div key={reason.id} style={{ display: "flex", gap: 18, alignItems: "flex-start" }}>
            <div
              style={{
                flex: "none",
                width: 16,
                height: 16,
                marginTop: 14,
                borderRadius: 99,
                background: reason.severity === "safe" ? VERDICT_COLOR.SAFE : color,
              }}
            />
            <div style={{ fontSize: 31, fontWeight: 600, lineHeight: 1.35 }}>{reason.title[lang]}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "auto", display: "flex", flexWrap: "wrap", gap: 14 }}>
        {result.helplines.slice(0, 4).map((line) => (
          <div
            key={line.id}
            style={{
              padding: "14px 22px",
              borderRadius: 18,
              background: C.panel,
              border: `2px solid ${C.border}`,
              fontSize: 26,
            }}
          >
            <span style={{ color: C.muted }}>{pick(lang, line.name, line.name_bn)} </span>
            <b style={{ fontSize: 30, fontFamily: '"JetBrains Mono Variable", monospace' }}>{line.number}</b>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 22, color: C.muted }}>{result.disclaimer[lang]}</div>
    </div>
  );
});
