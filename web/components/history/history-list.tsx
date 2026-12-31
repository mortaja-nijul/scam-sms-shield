"use client";

import { ChevronDown, Loader2, ScanSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { L } from "@/components/l";
import { useLang, useT } from "@/components/lang-toggle";
import { VERDICT_TEXT, VERDICT_TONE } from "@/components/scanner/verdict";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, clearHistory, deleteHistoryItem, fetchHistory } from "@/lib/api";
import { categoryName } from "@/lib/categories";
import { getClientId } from "@/lib/client-id";
import { formatDateTime } from "@/lib/format";
import type { HistoryItem, HistoryPage, Verdict } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGE = 20;
const FILTERS: { value: Verdict | null; label: string; bn: string }[] = [
  { value: null, label: "All", bn: "সব" },
  { value: "SCAM", label: "Scam", bn: "প্রতারণা" },
  { value: "SUSPICIOUS", label: "Suspicious", bn: "সন্দেহজনক" },
  { value: "SAFE", label: "Safe", bn: "নিরাপদ" },
];

type ErrorKey = "offline" | "load" | "delete" | "clear";
const ERRORS: Record<ErrorKey, { en: string; bn: string }> = {
  offline: { en: "The service could not be reached.", bn: "সার্ভিসে সংযোগ পাওয়া যায়নি।" },
  load: { en: "History could not be loaded.", bn: "ইতিহাস লোড করা যায়নি।" },
  delete: { en: "That scan could not be deleted. Try again.", bn: "যাচাইটি মোছা যায়নি। আবার চেষ্টা করুন।" },
  clear: { en: "History could not be cleared. Try again.", bn: "ইতিহাস মোছা যায়নি। আবার চেষ্টা করুন।" },
};

type Load = "loading" | "ready" | "error";

const noSubscribe = () => () => {};

export function HistoryList() {
  // "" while rendering on the server, null when the browser blocks storage.
  const clientId = useSyncExternalStore(noSubscribe, getClientId, () => "");
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [status, setStatus] = useState<Load>("loading");
  const [error, setError] = useState<ErrorKey | null>(null);
  const lang = useLang();
  const t = useT();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const apply = useCallback((page: HistoryPage, offset: number) => {
    setItems((current) => (offset === 0 ? page.items : [...current, ...page.items]));
    setTotal(page.total);
    setStatus("ready");
  }, []);

  const fail = useCallback((e: unknown) => {
    setError(e instanceof ApiError && e.code === "offline" ? "offline" : "load");
    setStatus("error");
  }, []);

  const load = useCallback(
    (id: string, filter: Verdict | null, offset: number) =>
      fetchHistory(id, { limit: PAGE, offset, verdict: filter }).then((page) => apply(page, offset), fail),
    [apply, fail],
  );

  useEffect(() => {
    if (!clientId) return;
    let live = true;
    fetchHistory(clientId, { limit: PAGE, offset: 0, verdict }).then(
      (page) => live && apply(page, 0),
      (e) => live && fail(e),
    );
    return () => {
      live = false;
    };
  }, [clientId, verdict, apply, fail]);

  async function remove(id: string) {
    if (!clientId) return;
    setBusyId(id);
    try {
      await deleteHistoryItem(clientId, id);
      setItems((current) => current.filter((item) => item.id !== id));
      setTotal((n) => n - 1);
    } catch {
      setError("delete");
    } finally {
      setBusyId(null);
    }
  }

  async function clearAll() {
    if (!clientId) return;
    setBusyId("all");
    try {
      await clearHistory(clientId);
      setItems([]);
      setTotal(0);
      setConfirmClear(false);
    } catch {
      setError("clear");
    } finally {
      setBusyId(null);
    }
  }

  async function loadMore() {
    if (!clientId) return;
    setLoadingMore(true);
    await load(clientId, verdict, items.length);
    setLoadingMore(false);
  }

  if (clientId === null) {
    return (
      <Card>
        <CardContent className="text-muted pt-5 text-sm">
          <L
            en="This browser blocks local storage, so there is no history to show. Scans still work."
            bn="এই ব্রাউজার লোকাল স্টোরেজ বন্ধ রেখেছে, তাই দেখানোর মতো ইতিহাস নেই। যাচাই তবুও কাজ করবে।"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t("Filter by verdict", "ফলাফল অনুযায়ী বাছাই")}
          className="flex flex-wrap gap-1.5"
        >
          {FILTERS.map((filter) => (
            <Button
              key={filter.label}
              size="sm"
              variant={verdict === filter.value ? "default" : "outline"}
              aria-pressed={verdict === filter.value}
              onClick={() => {
                setStatus("loading");
                setVerdict(filter.value);
              }}
            >
              <L en={filter.label} bn={filter.bn} />
            </Button>
          ))}
        </div>
        {total > 0 && verdict === null && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <span className="text-sm">
                  <L en={`Delete all ${total} saved scans?`} bn={`সংরক্ষিত ${total}টি যাচাই সব মুছবেন?`} />
                </span>
                <Button size="sm" variant="outline" onClick={() => setConfirmClear(false)}>
                  <L en="Cancel" bn="বাতিল" />
                </Button>
                <Button
                  size="sm"
                  className="bg-scam hover:bg-scam/90 text-white"
                  onClick={() => void clearAll()}
                  disabled={busyId === "all"}
                >
                  {busyId === "all" && <Loader2 className="animate-spin" />}
                  <L en="Delete all" bn="সব মুছুন" />
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setConfirmClear(true)}>
                <Trash2 />
                <L en="Clear history" bn="ইতিহাস মুছুন" />
              </Button>
            )}
          </div>
        )}
      </div>

      {error && status === "ready" && (
        <p role="alert" className="text-scam text-sm">
          <L en={ERRORS[error].en} bn={ERRORS[error].bn} />
        </p>
      )}

      {status === "loading" && (
        <div
          className="flex flex-col gap-3"
          aria-busy="true"
          aria-label={t("Loading history", "ইতিহাস লোড হচ্ছে")}
        >
          {[0, 1, 2].map((n) => (
            <div key={n} className="border-border bg-panel h-24 animate-pulse rounded-xl border" />
          ))}
        </div>
      )}

      {status === "error" && (
        <Card role="alert" className="border-scam/50">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5 text-sm">
            {error && <L en={ERRORS[error].en} bn={ERRORS[error].bn} />}
            <Button size="sm" variant="outline" onClick={() => clientId && void load(clientId, verdict, 0)}>
              <L en="Try again" bn="আবার চেষ্টা করুন" />
            </Button>
          </CardContent>
        </Card>
      )}

      {status === "ready" && items.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="text-muted flex flex-col items-center gap-3 pt-6 text-center text-sm">
            {verdict ? (
              <L
                en={`No ${FILTERS.find((f) => f.value === verdict)?.label.toLowerCase()} scans saved.`}
                bn={`কোনো ${FILTERS.find((f) => f.value === verdict)?.bn} যাচাই সংরক্ষিত নেই।`}
              />
            ) : (
              <L en="No saved scans yet." bn="এখনো কোনো যাচাই সংরক্ষিত নেই।" />
            )}
            <Button asChild size="sm">
              <Link href="/scan">
                <ScanSearch />
                <L en="Check a message" bn="মেসেজ যাচাই করুন" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {status === "ready" && items.length > 0 && (
        <>
          <p className="text-muted text-sm">
            <L
              en={`${total} saved scan${total === 1 ? "" : "s"}. Phone numbers, codes and ids are hidden.`}
              bn={`${total}টি সংরক্ষিত যাচাই। ফোন নম্বর, কোড ও আইডি লুকানো আছে।`}
            />
          </p>
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const tone = VERDICT_TONE[item.verdict];
              return (
                <li key={item.id}>
                  <Card>
                    <CardContent className="flex flex-col gap-3 pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={tone}>
                          <L en={VERDICT_TEXT[item.verdict].en} bn={VERDICT_TEXT[item.verdict].bn} />
                        </Badge>
                        <span className="font-mono text-sm">{item.risk_score}/100</span>
                        <span className="text-muted text-sm">
                          <L en={categoryName(item.category).en} bn={categoryName(item.category).bn} />
                        </span>
                        <time dateTime={item.created_at} className="text-muted ml-auto text-xs">
                          {formatDateTime(item.created_at, lang)}
                        </time>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          aria-label={t(
                            `Delete the scan from ${formatDateTime(item.created_at)}`,
                            `${formatDateTime(item.created_at, "bn")} এর যাচাই মুছুন`,
                          )}
                          disabled={busyId === item.id}
                          onClick={() => void remove(item.id)}
                        >
                          {busyId === item.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        </Button>
                      </div>
                      <p className="text-sm leading-relaxed break-words">{item.masked_text}</p>
                      {item.reasons.length > 0 && (
                        <details className="group text-sm">
                          <summary className="text-muted hover:text-foreground flex cursor-pointer list-none items-center gap-1">
                            <ChevronDown
                              className="size-4 transition-transform group-open:rotate-180"
                              aria-hidden
                            />
                            <L
                              en={`${item.reasons.length} reason${item.reasons.length === 1 ? "" : "s"}`}
                              bn={`${item.reasons.length}টি কারণ`}
                            />
                          </summary>
                          <ul className="mt-2 flex flex-col gap-1 pl-5">
                            {item.reasons.map((reason) => (
                              <li key={reason.id} className="flex flex-wrap items-center gap-2">
                                <span
                                  className={cn(
                                    "size-1.5 rounded-full",
                                    reason.severity === "safe"
                                      ? "bg-safe"
                                      : reason.severity === "high"
                                        ? "bg-scam"
                                        : "bg-suspicious",
                                  )}
                                  aria-hidden
                                />
                                <L en={reason.title} bn={reason.title_bn ?? reason.title} />
                                <span className="text-muted text-xs">
                                  {reason.source === "ml" ? (
                                    <L en="ML model" bn="এমএল মডেল" />
                                  ) : (
                                    <L en="Security rule" bn="নিরাপত্তা নিয়ম" />
                                  )}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
          {items.length < total && (
            <Button
              variant="outline"
              className="self-center"
              onClick={() => void loadMore()}
              disabled={loadingMore}
            >
              {loadingMore && <Loader2 className="animate-spin" />}
              <L en="Show more" bn="আরও দেখুন" />
            </Button>
          )}
        </>
      )}
    </div>
  );
}
