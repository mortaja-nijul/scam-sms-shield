import type { Metadata } from "next";

import { HistoryList } from "@/components/history/history-list";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Scan history</h1>
        <p className="text-muted mt-2">
          Scans saved from this browser in the last 30 days. Only a masked copy of each message is kept, and
          you can delete any of them.
        </p>
      </div>
      <HistoryList />
    </div>
  );
}
