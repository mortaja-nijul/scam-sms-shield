"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { L } from "@/components/l";
import { useLang, useT } from "@/components/lang-toggle";
import { VERDICT_TEXT, VERDICT_TONE } from "@/components/scanner/verdict";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchHistory, fetchStatistics } from "@/lib/api";
import { categoryName } from "@/lib/categories";
import { getClientId } from "@/lib/client-id";
import { formatDateTime, formatDay } from "@/lib/format";
import type { HistoryItem, Statistics } from "@/lib/types";
import { cn } from "@/lib/utils";

import { BarList, ColumnChart } from "./charts";

const noSubscribe = () => () => {};
type Scope = "mine" | "all";
type Data = { stats: Statistics; recent: HistoryItem[] };

const TILE_TEXT = { safe: "text-safe", suspicious: "text-suspicious", scam: "text-scam" } as const;

function share(part: number, total: number) {
  return total ? `${Math.round((part / total) * 100)}%` : "0%";
}

export function Dashboard() {
  const clientId = useSyncExternalStore(noSubscribe, getClientId, () => "");
  const [scope, setScope] = useState<Scope>("mine");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const lang = useLang();
  const t = useT();

  useEffect(() => {
    if (clientId === "") return; // still on the server
    let live = true;
    const effectiveScope: Scope = clientId ? scope : "all";
    Promise.all([
      fetchStatistics(effectiveScope, clientId),
      clientId ? fetchHistory(clientId, { limit: 5 }).then((page) => page.items) : Promise.resolve([]),
    ]).then(
      ([stats, recent]) => {
        if (!live) return;
        setData({ stats, recent });
        setError(false);
      },
      () => live && setError(true),
    );
    return () => {
      live = false;
    };
  }, [clientId, scope]);

  const shownScope: Scope = clientId === null ? "all" : scope;
  const stats = data?.stats;
  const loading = !data && !error;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t("Whose scans to count", "কার যাচাই গোনা হবে")}
          className="flex gap-1.5"
        >
          {(["mine", "all"] as const).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={shownScope === value ? "default" : "outline"}
              aria-pressed={shownScope === value}
              disabled={value === "mine" && clientId === null}
              onClick={() => {
                setData(null);
                setScope(value);
              }}
            >
              {value === "mine" ? <L en="My scans" bn="আমার যাচাই" /> : <L en="Everyone" bn="সবার" />}
            </Button>
          ))}
        </div>
        <p className="text-muted text-xs">
          {shownScope === "mine" ? (
            <L en="Counts the scans saved from this browser." bn="এই ব্রাউজার থেকে সংরক্ষিত যাচাই গোনা হয়।" />
          ) : (
            <L
              en="Counts every saved scan on this demo server. Only counts are shown."
              bn="এই ডেমো সার্ভারের সব সংরক্ষিত যাচাই গোনা হয়। শুধু সংখ্যা দেখানো হয়।"
            />
          )}
        </p>
      </div>

      {error && (
        <Card role="alert" className="border-scam/50">
          <CardContent className="pt-5 text-sm">
            <L
              en="The statistics could not be loaded. Try again in a moment."
              bn="পরিসংখ্যান লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।"
            />
          </CardContent>
        </Card>
      )}

      {loading && (
        <p className="text-muted flex items-center gap-2 text-sm" aria-live="polite">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          <L en="Loading statistics…" bn="পরিসংখ্যান লোড হচ্ছে…" />
        </p>
      )}

      {stats && stats.total === 0 && (
        <Card className="border-dashed">
          <CardContent className="text-muted flex flex-col items-center gap-3 pt-6 text-center text-sm">
            {shownScope === "mine" ? (
              <L
                en="No saved scans yet. Check a message with “Save to my history” on, and its numbers will show here."
                bn="এখনো কোনো যাচাই সংরক্ষিত নেই। “আমার ইতিহাসে রাখুন” চালু রেখে একটি মেসেজ যাচাই করুন, তার পরিসংখ্যান এখানে দেখা যাবে।"
              />
            ) : (
              <L
                en="No scans have been saved on this server yet."
                bn="এই সার্ভারে এখনো কোনো যাচাই সংরক্ষিত হয়নি।"
              />
            )}
            <Button asChild size="sm">
              <Link href="/scan">
                <L en="Check a message" bn="মেসেজ যাচাই করুন" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {stats && stats.total > 0 && (
        <>
          <section aria-label={t("Totals", "মোট")} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-muted text-sm">
                  <L en="Messages analyzed" bn="যাচাই করা মেসেজ" />
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold">{stats.total}</p>
                <p className="text-muted mt-1 text-xs">
                  <L en={`Average risk ${stats.average_risk}`} bn={`গড় ঝুঁকি ${stats.average_risk}`} />
                </p>
              </CardContent>
            </Card>
            {(["SCAM", "SUSPICIOUS", "SAFE"] as const).map((verdict) => (
              <Card key={verdict}>
                <CardContent className="pt-5">
                  <p className="text-muted text-sm">
                    <L en={VERDICT_TEXT[verdict].en} bn={VERDICT_TEXT[verdict].bn} />
                  </p>
                  <p
                    className={cn("mt-1 font-mono text-3xl font-semibold", TILE_TEXT[VERDICT_TONE[verdict]])}
                  >
                    {stats.verdicts[verdict]}
                  </p>
                  <p className="text-muted mt-1 text-xs">
                    <L
                      en={`${share(stats.verdicts[verdict], stats.total)} of all`}
                      bn={`মোটের ${share(stats.verdicts[verdict], stats.total)}`}
                    />
                  </p>
                </CardContent>
              </Card>
            ))}
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>
                  <L en="Risk score distribution" bn="ঝুঁকির মাত্রার বণ্টন" />
                </CardTitle>
                <CardDescription>
                  <L
                    en="How many scans fell in each range of the risk score."
                    bn="ঝুঁকির মাত্রার প্রতিটি সীমায় কতগুলো যাচাই পড়েছে।"
                  />
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ColumnChart
                  caption={t("Scans by risk score", "ঝুঁকির মাত্রা অনুযায়ী যাচাই")}
                  marks={[
                    { at: 35, label: t("Suspicious from 35", "৩৫ থেকে সন্দেহজনক") },
                    { at: 65, label: t("Scam from 65", "৬৫ থেকে প্রতারণা") },
                  ]}
                  columns={stats.risk_distribution.map((b) => ({
                    label: String(b.from),
                    title: t(
                      `${b.from} to ${b.to}: ${b.count} scan${b.count === 1 ? "" : "s"}`,
                      `${b.from} থেকে ${b.to}: ${b.count}টি যাচাই`,
                    ),
                    parts: [{ value: b.count, tone: "brand" }],
                  }))}
                  head={[t("Risk score", "ঝুঁকির মাত্রা"), t("Scans", "যাচাই")]}
                  rows={stats.risk_distribution.map((b) => [
                    t(`${b.from} to ${b.to}`, `${b.from} থেকে ${b.to}`),
                    String(b.count),
                  ])}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <L en="Last 14 days" bn="গত ১৪ দিন" />
                </CardTitle>
                <CardDescription className="flex flex-wrap gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="bg-brand size-2.5 rounded-sm" aria-hidden />{" "}
                    <L en="Suspicious or scam" bn="সন্দেহজনক বা প্রতারণা" />
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="bg-muted/40 size-2.5 rounded-sm" aria-hidden />{" "}
                    <L en="Safe" bn="নিরাপদ" />
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ColumnChart
                  caption={t("Scans per day", "দিনপ্রতি যাচাই")}
                  columns={stats.daily.map((d) => ({
                    label: formatDay(d.date).split(" ")[0],
                    title: t(
                      `${formatDay(d.date)}: ${d.total} scans, ${d.flagged} flagged`,
                      `${formatDay(d.date, "bn")}: ${d.total}টি যাচাই, ${d.flagged}টি চিহ্নিত`,
                    ),
                    parts: [
                      { value: d.flagged, tone: "brand" },
                      { value: d.total - d.flagged, tone: "muted" },
                    ],
                  }))}
                  head={[t("Day", "দিন"), t("Scans", "যাচাই"), t("Flagged", "চিহ্নিত")]}
                  rows={stats.daily.map((d) => [formatDay(d.date, lang), String(d.total), String(d.flagged)])}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <L en="Languages" bn="ভাষা" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <BarList
                  caption={t("Scans by language", "ভাষা অনুযায়ী যাচাই")}
                  unit={t("scans", "যাচাই")}
                  data={[
                    { label: t("Bangla", "বাংলা"), value: stats.languages.bangla },
                    { label: t("English", "ইংরেজি"), value: stats.languages.english },
                    { label: t("Banglish", "বাংলিশ"), value: stats.languages.banglish },
                  ]}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  <L en="Scam types found" bn="পাওয়া প্রতারণার ধরন" />
                </CardTitle>
                <CardDescription>
                  <L
                    en="For scans marked Suspicious or Scam."
                    bn="সন্দেহজনক বা প্রতারণা চিহ্নিত যাচাইয়ের জন্য।"
                  />
                </CardDescription>
              </CardHeader>
              <CardContent>
                {stats.categories.length === 0 ? (
                  <p className="text-muted text-sm">
                    <L
                      en="No suspicious or scam messages yet."
                      bn="এখনো কোনো সন্দেহজনক বা প্রতারণার মেসেজ নেই।"
                    />
                  </p>
                ) : (
                  <BarList
                    caption={t("Flagged scans by type", "ধরন অনুযায়ী চিহ্নিত যাচাই")}
                    unit={t("scans", "যাচাই")}
                    data={stats.categories.map((c) => ({ label: categoryName(c.id)[lang], value: c.count }))}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {data && data.recent.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>
              <L en="Your recent scans" bn="আপনার সাম্প্রতিক যাচাই" />
            </CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link href="/history">
                <L en="All history" bn="সব ইতিহাস" /> <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-border divide-y">
              {data.recent.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <Badge tone={VERDICT_TONE[item.verdict]}>
                    <L en={VERDICT_TEXT[item.verdict].en} bn={VERDICT_TEXT[item.verdict].bn} />
                  </Badge>
                  <span className="min-w-0 flex-1 truncate">{item.masked_text}</span>
                  <time dateTime={item.created_at} className="text-muted text-xs">
                    {formatDateTime(item.created_at, lang)}
                  </time>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
