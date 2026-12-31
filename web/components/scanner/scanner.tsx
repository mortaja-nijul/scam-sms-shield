"use client";

import { Eraser, History, Loader2, RotateCcw, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { L } from "@/components/l";
import { useT } from "@/components/lang-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, analyzeMessage, MAX_CHARS, warmUp } from "@/lib/api";
import { getClientId, getSavePreference, setSavePreference } from "@/lib/client-id";
import { detectLanguage, LANGUAGE_NAMES } from "@/lib/language";
import { SAMPLES } from "@/lib/samples";
import type { AnalyzeResult, LanguageChoice } from "@/lib/types";
import { cn } from "@/lib/utils";

import { ResultView } from "./result-view";

const ERROR_TEXT: Record<string, { en: string; bn: string }> = {
  offline: {
    en: "The checking service could not be reached. Check your connection and try again.",
    bn: "যাচাই সার্ভিসে সংযোগ পাওয়া যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।",
  },
  too_long: {
    en: `The message is too long. Paste up to ${MAX_CHARS} characters.`,
    bn: `মেসেজটি অনেক বড়। সর্বোচ্চ ${MAX_CHARS} অক্ষর পেস্ট করুন।`,
  },
  timeout: {
    en: "The check took too long. The service may have been starting up, so try again.",
    bn: "যাচাইয়ে অনেক সময় লেগেছে। সার্ভিসটি হয়তো চালু হচ্ছিল, আবার চেষ্টা করুন।",
  },
  invalid: { en: "Paste a message to check.", bn: "যাচাই করতে একটি মেসেজ পেস্ট করুন।" },
  busy: {
    en: "Too many checks in a short time. Wait a minute and try again.",
    bn: "অল্প সময়ে অনেকবার যাচাই করা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  },
  server: {
    en: "The checking service had a problem. Try again in a moment.",
    bn: "যাচাই সার্ভিসে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।",
  },
};

/** Codes where trying the same message again can work. */
const RETRYABLE = new Set(["offline", "timeout", "server", "busy"]);

/** After this long, the loading card explains that the first scan can be slower. */
const SLOW_AFTER_MS = 3_000;

const SAMPLE_DOT = { scam: "bg-scam", suspicious: "bg-suspicious", safe: "bg-safe" } as const;

const noSubscribe = () => () => {};

type State =
  | { status: "idle" }
  | { status: "loading"; slow: boolean }
  | { status: "done"; result: AnalyzeResult; message: string }
  | { status: "error"; code: string; text: string };

export function Scanner() {
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState<LanguageChoice>("auto");
  const [state, setState] = useState<State>({ status: "idle" });
  const t = useT();
  const controller = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const storedSave = useSyncExternalStore(noSubscribe, getSavePreference, () => false);
  const [saveOverride, setSaveOverride] = useState<boolean | null>(null);
  const save = saveOverride ?? storedSave;

  useEffect(() => {
    void warmUp();
  }, []);

  const detected = detectLanguage(message);
  const length = Array.from(message).length;
  const tooLong = length > MAX_CHARS;
  const canScan = message.trim().length > 0 && !tooLong && state.status !== "loading";

  async function scan(text = message) {
    if (!text.trim() || Array.from(text).length > MAX_CHARS) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: "loading", slow: false });
    const slowTimer = setTimeout(() => {
      if (!current.signal.aborted)
        setState((s) => (s.status === "loading" ? { status: "loading", slow: true } : s));
    }, SLOW_AFTER_MS);
    try {
      const clientId = save ? getClientId() : null;
      const result = await analyzeMessage(text, language, { signal: current.signal, clientId, save });
      setState({ status: "done", result, message: text });
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const code = error instanceof ApiError ? error.code : "server";
      setState({ status: "error", code: code in ERROR_TEXT ? code : "server", text });
    } finally {
      clearTimeout(slowTimer);
    }
  }

  function clear() {
    controller.current?.abort();
    setMessage("");
    setState({ status: "idle" });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card className="h-fit">
        <CardContent className="flex flex-col gap-4 pt-5">
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void scan();
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="sms" className="font-medium">
                <L en="Paste the SMS" bn="এসএমএস পেস্ট করুন" />
              </label>
              {detected && language === "auto" && (
                <Badge tone="brand" aria-live="polite">
                  <L
                    en={`Detected: ${LANGUAGE_NAMES[detected].en}`}
                    bn={`শনাক্ত: ${LANGUAGE_NAMES[detected].bn}`}
                  />
                </Badge>
              )}
            </div>
            <Textarea
              id="sms"
              rows={7}
              value={message}
              placeholder={t(
                "Paste a bKash, Nagad, Rocket, bank or any other SMS here…",
                "বিকাশ, নগদ, রকেট, ব্যাংক বা যেকোনো এসএমএস এখানে পেস্ট করুন…",
              )}
              aria-describedby="sms-count"
              aria-invalid={tooLong || undefined}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void scan();
                }
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span id="language-label" className="text-muted text-sm">
                  <L en="Language" bn="ভাষা" />
                </span>
                <Select value={language} onValueChange={(value) => setLanguage(value as LanguageChoice)}>
                  <SelectTrigger aria-labelledby="language-label" className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">{t("Auto-detect", "নিজে থেকে")}</SelectItem>
                    <SelectItem value="bangla">{t("Bangla", "বাংলা")}</SelectItem>
                    <SelectItem value="english">{t("English", "ইংরেজি")}</SelectItem>
                    <SelectItem value="banglish">{t("Banglish", "বাংলিশ")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <span id="sms-count" className={cn("font-mono text-xs", tooLong ? "text-scam" : "text-muted")}>
                {length} / {MAX_CHARS}
              </span>
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={!canScan}>
                {state.status === "loading" ? <Loader2 className="animate-spin" /> : <ScanSearch />}
                {state.status === "loading" ? (
                  <L en="Checking…" bn="যাচাই হচ্ছে…" />
                ) : (
                  <L en="Scan message" bn="মেসেজ যাচাই করুন" />
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={clear}
                disabled={!message && state.status === "idle"}
              >
                <Eraser />
                <L en="Clear" bn="মুছুন" />
              </Button>
            </div>
          </form>

          <div>
            <p className="text-muted mb-2 text-sm">
              <L en="Or try a sample" bn="অথবা একটি নমুনা দেখুন" />
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setMessage(sample.text);
                    void scan(sample.text);
                  }}
                  className="border-border bg-panel-2 hover:border-brand focus-visible:ring-brand inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className={cn("size-1.5 rounded-full", SAMPLE_DOT[sample.kind])} aria-hidden />
                  <L en={sample.label} bn={sample.labelBn} />
                </button>
              ))}
            </div>
          </div>
          <div className="border-border bg-panel-2/60 flex items-start gap-3 rounded-lg border p-3">
            <Switch
              id="save-history"
              checked={save}
              onCheckedChange={(checked) => {
                setSaveOverride(checked);
                setSavePreference(checked);
              }}
              className="mt-0.5"
            />
            <div className="text-xs">
              <label htmlFor="save-history" className="text-foreground font-medium">
                <L en="Save to my history" bn="আমার ইতিহাসে রাখুন" />
              </label>
              <p className="text-muted mt-0.5">
                {save ? (
                  <L
                    en="A copy with phone numbers, codes and ids hidden is kept for this browser for 30 days."
                    bn="ফোন নম্বর, কোড ও আইডি লুকিয়ে একটি কপি এই ব্রাউজারের জন্য ৩০ দিন রাখা হবে।"
                  />
                ) : (
                  <L
                    en="Off: your message is checked and then forgotten. Nothing is saved."
                    bn="বন্ধ: মেসেজ যাচাইয়ের পর ভুলে যাওয়া হয়। কিছুই সংরক্ষণ হয় না।"
                  />
                )}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div ref={resultRef} className="scroll-mt-20">
        {state.status === "idle" && (
          <Card className="flex min-h-64 items-center justify-center border-dashed">
            <p className="text-muted max-w-xs p-6 text-center text-sm">
              <L
                en="The verdict, the risky words and what to do next will show here."
                bn="ফলাফল, ঝুঁকিপূর্ণ শব্দ আর এরপর কী করবেন, তা এখানে দেখা যাবে।"
              />
            </p>
          </Card>
        )}
        {state.status === "loading" && (
          <Card className="min-h-64 overflow-hidden" aria-busy="true">
            <div className="bg-brand h-0.5 w-full animate-pulse" />
            <CardContent className="flex flex-col gap-3 pt-5">
              <p className="text-muted text-sm" aria-live="polite">
                {state.slow ? (
                  <L
                    en="Still checking. The first scan after a quiet spell can take a few seconds while the service starts."
                    bn="এখনো যাচাই হচ্ছে। কিছুক্ষণ ব্যবহার না হলে প্রথম যাচাইয়ে সার্ভিস চালু হতে কয়েক সেকেন্ড লাগতে পারে।"
                  />
                ) : (
                  <L en="Checking the message…" bn="মেসেজটি যাচাই হচ্ছে…" />
                )}
              </p>
              <div className="bg-panel-2 h-6 w-1/2 animate-pulse rounded" />
              <div className="bg-panel-2 h-2.5 w-full animate-pulse rounded" />
              <div className="bg-panel-2 h-20 w-full animate-pulse rounded" />
            </CardContent>
          </Card>
        )}
        {state.status === "error" && (
          <Card role="alert" className="border-scam/50">
            <CardContent className="flex flex-col items-start gap-3 pt-5 text-sm">
              <p>
                <L en={ERROR_TEXT[state.code].en} bn={ERROR_TEXT[state.code].bn} />
              </p>
              {RETRYABLE.has(state.code) && (
                <Button variant="outline" size="sm" onClick={() => void scan(state.text)}>
                  <RotateCcw />
                  <L en="Try again" bn="আবার চেষ্টা করুন" />
                </Button>
              )}
            </CardContent>
          </Card>
        )}
        {state.status === "done" && (
          <div className="flex flex-col gap-3">
            {state.result.saved && (
              <p className="text-muted flex items-center gap-2 text-sm">
                <History className="text-brand size-4" aria-hidden />
                <L en="Saved to your history." bn="আপনার ইতিহাসে রাখা হয়েছে।" />
                <Link href="/history" className="text-brand hover:underline">
                  <L en="View history" bn="ইতিহাস দেখুন" />
                </Link>
              </p>
            )}
            <ResultView result={state.result} message={state.message} />
          </div>
        )}
      </div>
    </div>
  );
}
