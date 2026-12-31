import type { Metadata } from "next";

import { L } from "@/components/l";

import { Scanner } from "@/components/scanner/scanner";

export const metadata: Metadata = { title: "Scanner" };

export default function ScanPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          <L en="SMS scanner" bn="এসএমএস স্ক্যানার" />
        </h1>
        <p className="text-muted mt-2">
          <L
            en="Paste any SMS in Bangla, English or Banglish to check it for scam signs."
            bn="প্রতারণার লক্ষণ আছে কিনা দেখতে বাংলা, ইংরেজি বা বাংলিশে যেকোনো এসএমএস পেস্ট করুন।"
          />
        </p>
      </div>
      <Scanner />
    </div>
  );
}
