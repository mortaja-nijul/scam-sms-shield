"use client";

import { ImageDown, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";

import { L } from "@/components/l";
import { useLang, useT } from "@/components/lang-toggle";
import { Button } from "@/components/ui/button";
import type { AnalyzeResult } from "@/lib/types";

import { CARD_HEIGHT, CARD_WIDTH, ReportCard } from "./report-card";

export function imageFileName(result: AnalyzeResult) {
  return `scam-sms-shield-${result.verdict.toLowerCase()}-${result.risk_score}.png`;
}

/** Turns the result into a PNG card the person can save or share. */
export function SaveImage({ result, message }: { result: AnalyzeResult; message: string }) {
  const lang = useLang();
  const t = useT();
  const cardRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The card is drawn off screen only while the picture is being made, so it
  // never doubles the result for screen readers or page search.
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    if (!image) return;
    dialogRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setImage(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [image]);

  async function save() {
    setBusy(true);
    setFailed(false);
    flushSync(() => setDrawing(true));
    try {
      if (!cardRef.current) throw new Error("The report card did not render.");
      // Loaded only when needed, so it does not slow down the first visit.
      const { toPng } = await import("html-to-image");
      await document.fonts?.ready;
      const url = await toPng(cardRef.current, {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        pixelRatio: 1,
        cacheBust: true,
      });
      setImage(url);
      const link = document.createElement("a");
      link.href = url;
      link.download = imageFileName(result);
      link.click();
    } catch {
      setFailed(true);
    } finally {
      setDrawing(false);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => void save()}
        disabled={busy}
        className="self-start"
      >
        {busy ? <Loader2 className="animate-spin" /> : <ImageDown />}
        <L en="Save as image" bn="ছবি হিসেবে রাখুন" />
      </Button>
      {failed && (
        <p role="alert" className="text-scam text-sm">
          <L
            en="The image could not be made in this browser. Try again, or take a screenshot."
            bn="এই ব্রাউজারে ছবি তৈরি করা যায়নি। আবার চেষ্টা করুন, অথবা স্ক্রিনশট নিন।"
          />
        </p>
      )}

      {drawing &&
        createPortal(
          <div aria-hidden style={{ position: "fixed", left: -12000, top: 0, pointerEvents: "none" }}>
            <ReportCard ref={cardRef} result={result} message={message} lang={lang} />
          </div>,
          document.body,
        )}

      {image && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setImage(null)}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("Report image", "রিপোর্টের ছবি")}
            className="border-border bg-panel w-full max-w-sm rounded-xl border p-4 shadow-2xl outline-none"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-start gap-3">
              <p className="text-muted text-sm">
                <L
                  en="Your report image is ready. If it did not download, press and hold (or right-click) the picture to save it."
                  bn="রিপোর্টের ছবি তৈরি। ডাউনলোড না হলে ছবিটির উপর চেপে ধরে (বা রাইট-ক্লিক করে) সেভ করুন।"
                />
              </p>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="ml-auto size-8 shrink-0"
                aria-label={t("Close", "বন্ধ করুন")}
                onClick={() => setImage(null)}
              >
                <X />
              </Button>
            </div>
            {/* A data URL made in the browser, so next/image has nothing to optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={t(
                `Report: ${result.verdict_label.en}, risk ${result.risk_score} out of 100`,
                `রিপোর্ট: ${result.verdict_label.bn}, ঝুঁকি ১০০ এর মধ্যে ${result.risk_score}`,
              )}
              className="border-border w-full rounded-lg border"
            />
          </div>
        </div>
      )}
    </div>
  );
}
