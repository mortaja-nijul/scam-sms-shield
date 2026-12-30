import type { Metadata } from "next";

import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Security dashboard</h1>
        <p className="text-muted mt-2 max-w-3xl">
          Live numbers from saved scans. The demo server keeps its database in temporary storage, so the
          numbers for everyone can start again from zero after a restart.
        </p>
      </div>
      <Dashboard />
    </div>
  );
}
