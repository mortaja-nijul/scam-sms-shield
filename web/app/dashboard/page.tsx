import type { Metadata } from "next";

import { L } from "@/components/l";

import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          <L en="Security dashboard" bn="নিরাপত্তা ড্যাশবোর্ড" />
        </h1>
        <p className="text-muted mt-2 max-w-3xl">
          <L
            en="Live numbers from saved scans. Only counts are shown, never the text of a message. The demo server's numbers for everyone can start again from zero after a restart."
            bn="সংরক্ষিত যাচাই থেকে সরাসরি পরিসংখ্যান। শুধু সংখ্যা দেখানো হয়, কোনো মেসেজের লেখা কখনো নয়। ডেমো সার্ভার রিস্টার্ট হলে সবার পরিসংখ্যান আবার শূন্য থেকে শুরু হতে পারে।"
          />
        </p>
      </div>
      <Dashboard />
    </div>
  );
}
