import Link from "next/link";

import { L } from "@/components/l";

export function SiteFooter() {
  return (
    <footer className="border-border mt-16 border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
        <p>
          <L
            en="An AI-assisted detection tool, not a guarantee. When in doubt, call bKash 16247, Nagad 16167, Rocket 16216 or Bangladesh Bank 16236."
            bn="এটি এআই-সহায়ক যাচাই, নিশ্চয়তা নয়। সন্দেহ হলে বিকাশ ১৬২৪৭, নগদ ১৬১৬৭, রকেট ১৬২১৬ বা বাংলাদেশ ব্যাংক ১৬২৩৬ নম্বরে ফোন করুন।"
          />
        </p>
        <div className="flex gap-4">
          <Link href="/about" className="hover:text-foreground">
            <L en="About" bn="প্রকল্প সম্পর্কে" />
          </Link>
          <a href="https://github.com/mortaja-nijul/scam-sms-shield" className="hover:text-foreground">
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
