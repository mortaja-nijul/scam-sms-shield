"use client";

import { Eraser, History, Loader2, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, analyzeMessage, MAX_CHARS } from "@/lib/api";
import { getClientId, getSavePreference, setSavePreference } from "@/lib/client-id";
import { detectLanguage, LANGUAGE_NAMES } from "@/lib/language";
import { SAMPLES } from "@/lib/samples";
import type { AnalyzeResult, LanguageChoice } from "@/lib/types";
import { cn } from "@/lib/utils";

import { ResultView } from "./result-view";

const ERROR_TEXT: Record<string, string> = {
  offline: "The checking service could not be reached. Check your connection and try again.",
  too_long: `The message is too long. Paste up to ${MAX_CHARS} characters.`,
  invalid: "Paste a message to check.",
  busy: "Too many checks in a short time. Wait a minute and try again.",
  server: "The checking service had a problem. Try again in a moment.",
};

const SAMPLE_DOT = { scam: "bg-scam", suspicious: "bg-suspicious", safe: "bg-safe" } as const;

const noSubscribe = () => () => {};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: AnalyzeResult; message: string }
  | { status: "error"; text: string };

export function Scanner() {
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState<LanguageChoice>("auto");
  const [state, setState] = useState<State>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const storedSave = useSyncExternalStore(noSubscribe, getSavePreference, () => false);
  const [saveOverride, setSaveOverride] = useState<boolean | null>(null);
  const save = saveOverride ?? storedSave;

  const detected = detectLanguage(message);
  const length = Array.from(message).length;
  const tooLong = length > MAX_CHARS;
  const canScan = message.trim().length > 0 && !tooLong && state.status !== "loading";

  async function scan(text = message) {
    if (!text.trim() || Array.from(text).length > MAX_CHARS) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: "loading" });
    try {
      const clientId = save ? getClientId() : null;
      const result = await analyzeMessage(text, language, { signal: current.signal, clientId, save });
      setState({ status: "done", result, message: text });
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const code = error instanceof ApiError ? error.code : "server";
      setState({ status: "error", text: ERROR_TEXT[code] });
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
                Paste the SMS
              </label>
              {detected && language === "auto" && (
                <Badge tone="brand" aria-live="polite">
                  Detected: {LANGUAGE_NAMES[detected]}
                </Badge>
              )}
            </div>
            <Textarea
              id="sms"
              rows={7}
              value={message}
              placeholder="Paste a bKash, Nagad, Rocket, bank or any other SMS here…"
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
                  Language
                </span>
                <Select value={language} onValueChange={(value) => setLanguage(value as LanguageChoice)}>
                  <SelectTrigger aria-labelledby="language-label" className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto-detect</SelectItem>
                    <SelectItem value="bangla">Bangla</SelectItem>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="banglish">Banglish</SelectItem>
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
                {state.status === "loading" ? "Checking…" : "Scan message"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={clear}
                disabled={!message && state.status === "idle"}
              >
                <Eraser />
                Clear
              </Button>
            </div>
          </form>

          <div>
            <p className="text-muted mb-2 text-sm">Or try a sample</p>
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
                  {sample.label}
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
                Save to my history
              </label>
              <p className="text-muted mt-0.5">
                {save
                  ? "A copy with phone numbers, codes and ids hidden is kept for this browser for 30 days."
                  : "Off: your message is checked and then forgotten. Nothing is saved."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div ref={resultRef} className="scroll-mt-20">
        {state.status === "idle" && (
          <Card className="flex min-h-64 items-center justify-center border-dashed">
            <p className="text-muted max-w-xs p-6 text-center text-sm">
              The verdict, the risky words and what to do next will show here.
            </p>
          </Card>
        )}
        {state.status === "loading" && (
          <Card className="min-h-64 overflow-hidden" aria-busy="true">
            <div className="bg-brand h-0.5 w-full animate-pulse" />
            <CardContent className="flex flex-col gap-3 pt-5">
              <p className="text-muted text-sm">Checking the message…</p>
              <div className="bg-panel-2 h-6 w-1/2 animate-pulse rounded" />
              <div className="bg-panel-2 h-2.5 w-full animate-pulse rounded" />
              <div className="bg-panel-2 h-20 w-full animate-pulse rounded" />
            </CardContent>
          </Card>
        )}
        {state.status === "error" && (
          <Card role="alert" className="border-scam/50">
            <CardContent className="pt-5 text-sm">{state.text}</CardContent>
          </Card>
        )}
        {state.status === "done" && (
          <div className="flex flex-col gap-3">
            {state.result.saved && (
              <p className="text-muted flex items-center gap-2 text-sm">
                <History className="text-brand size-4" aria-hidden />
                Saved to your history.
                <Link href="/history" className="text-brand hover:underline">
                  View history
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
