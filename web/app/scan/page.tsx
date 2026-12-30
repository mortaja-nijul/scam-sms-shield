import type { Metadata } from "next";

import { Scanner } from "@/components/scanner/scanner";

export const metadata: Metadata = { title: "Scanner" };

export default function ScanPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">SMS scanner</h1>
        <p className="text-muted mt-2">
          Paste any SMS in Bangla, English or Banglish to check it for scam signs.
        </p>
      </div>
      <Scanner />
    </div>
  );
}
