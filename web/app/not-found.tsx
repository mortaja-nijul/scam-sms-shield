import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="text-muted">That page does not exist.</p>
      <Button asChild>
        <Link href="/scan">Go to the scanner</Link>
      </Button>
    </div>
  );
}
