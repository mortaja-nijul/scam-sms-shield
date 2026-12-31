import Link from "next/link";

import { L } from "@/components/l";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">
        <L en="Page not found" bn="পেজটি পাওয়া যায়নি" />
      </h1>
      <p className="text-muted">
        <L en="That page does not exist." bn="এই পেজটির অস্তিত্ব নেই।" />
      </p>
      <Button asChild>
        <Link href="/scan">
          <L en="Go to the scanner" bn="স্ক্যানারে যান" />
        </Link>
      </Button>
    </div>
  );
}
