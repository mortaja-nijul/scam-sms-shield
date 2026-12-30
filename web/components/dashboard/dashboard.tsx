"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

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
        <div role="group" aria-label="Whose scans to count" className="flex gap-1.5">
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
              {value === "mine" ? "My scans" : "Everyone"}
            </Button>
          ))}
        </div>
        <p className="text-muted text-xs">
          {shownScope === "mine"
            ? "Counts the scans saved from this browser."
            : "Counts every saved scan on this demo server. Only counts are shown."}
        </p>
      </div>

      {error && (
        <Card role="alert" className="border-scam/50">
          <CardContent className="pt-5 text-sm">
            The statistics could not be loaded. Try again in a moment.
          </CardContent>
        </Card>
      )}

      {loading && (
        <p className="text-muted flex items-center gap-2 text-sm" aria-live="polite">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading statistics…
        </p>
      )}

      {stats && stats.total === 0 && (
        <Card className="border-dashed">
          <CardContent className="text-muted flex flex-col items-center gap-3 pt-6 text-center text-sm">
            {shownScope === "mine"
              ? "No saved scans yet. Check a message with “Save to my history” on, and its numbers will show here."
              : "No scans have been saved on this server yet."}
            <Button asChild size="sm">
              <Link href="/scan">Check a message</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {stats && stats.total > 0 && (
        <>
          <section aria-label="Totals" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-muted text-sm">Messages analyzed</p>
                <p className="mt-1 font-mono text-3xl font-semibold">{stats.total}</p>
                <p className="text-muted mt-1 text-xs">Average risk {stats.average_risk}</p>
              </CardContent>
            </Card>
            {(["SCAM", "SUSPICIOUS", "SAFE"] as const).map((verdict) => (
              <Card key={verdict}>
                <CardContent className="pt-5">
                  <p className="text-muted text-sm">{VERDICT_TEXT[verdict]}</p>
                  <p
                    className={cn("mt-1 font-mono text-3xl font-semibold", TILE_TEXT[VERDICT_TONE[verdict]])}
                  >
                    {stats.verdicts[verdict]}
                  </p>
                  <p className="text-muted mt-1 text-xs">
                    {share(stats.verdicts[verdict], stats.total)} of all
                  </p>
                </CardContent>
              </Card>
            ))}
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Risk score distribution</CardTitle>
                <CardDescription>How many scans fell in each range of the risk score.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ColumnChart
                  caption="Scans by risk score"
                  marks={[
                    { at: 35, label: "Suspicious from 35" },
                    { at: 65, label: "Scam from 65" },
                  ]}
                  columns={stats.risk_distribution.map((b) => ({
                    label: String(b.from),
                    title: `${b.from} to ${b.to}: ${b.count} scan${b.count === 1 ? "" : "s"}`,
                    parts: [{ value: b.count, tone: "brand" }],
                  }))}
                  head={["Risk score", "Scans"]}
                  rows={stats.risk_distribution.map((b) => [`${b.from} to ${b.to}`, String(b.count)])}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Last 14 days</CardTitle>
                <CardDescription className="flex flex-wrap gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="bg-brand size-2.5 rounded-sm" aria-hidden /> Suspicious or scam
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="bg-muted/40 size-2.5 rounded-sm" aria-hidden /> Safe
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <ColumnChart
                  caption="Scans per day"
                  columns={stats.daily.map((d) => ({
                    label: formatDay(d.date).split(" ")[0],
                    title: `${formatDay(d.date)}: ${d.total} scans, ${d.flagged} flagged`,
                    parts: [
                      { value: d.flagged, tone: "brand" },
                      { value: d.total - d.flagged, tone: "muted" },
                    ],
                  }))}
                  head={["Day", "Scans", "Flagged"]}
                  rows={stats.daily.map((d) => [formatDay(d.date), String(d.total), String(d.flagged)])}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Languages</CardTitle>
              </CardHeader>
              <CardContent>
                <BarList
                  caption="Scans by language"
                  data={[
                    { label: "Bangla", value: stats.languages.bangla },
                    { label: "English", value: stats.languages.english },
                    { label: "Banglish", value: stats.languages.banglish },
                  ]}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Scam types found</CardTitle>
                <CardDescription>For scans marked Suspicious or Scam.</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.categories.length === 0 ? (
                  <p className="text-muted text-sm">No suspicious or scam messages yet.</p>
                ) : (
                  <BarList
                    caption="Flagged scans by type"
                    data={stats.categories.map((c) => ({ label: categoryName(c.id), value: c.count }))}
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
            <CardTitle>Your recent scans</CardTitle>
            <Button asChild size="sm" variant="ghost">
              <Link href="/history">
                All history <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-border divide-y">
              {data.recent.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <Badge tone={VERDICT_TONE[item.verdict]}>{VERDICT_TEXT[item.verdict]}</Badge>
                  <span className="min-w-0 flex-1 truncate">{item.masked_text}</span>
                  <time dateTime={item.created_at} className="text-muted text-xs">
                    {formatDateTime(item.created_at)}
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
