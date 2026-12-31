import type { Metadata } from "next";

import { L } from "@/components/l";

import { HistoryList } from "@/components/history/history-list";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          <L en="Scan history" bn="যাচাইয়ের ইতিহাস" />
        </h1>
        <p className="text-muted mt-2">
          <L
            en="Scans saved from this browser in the last 30 days. Only a masked copy of each message is kept, and you can delete any of them."
            bn="গত ৩০ দিনে এই ব্রাউজার থেকে সংরক্ষিত যাচাই। প্রতিটি মেসেজের শুধু তথ্য লুকানো একটি কপি রাখা হয়, আর যেকোনোটি মুছে দিতে পারেন।"
          />
        </p>
      </div>
      <HistoryList />
    </div>
  );
}
