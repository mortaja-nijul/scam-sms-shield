import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-border mt-16 border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
        <p>
          An AI-assisted detection tool, not a guarantee. When in doubt, call bKash 16247, Nagad 16167, Rocket
          16216 or Bangladesh Bank 16236.
        </p>
        <div className="flex gap-4">
          <Link href="/about" className="hover:text-foreground">
            About
          </Link>
          <a href="https://github.com/mortaja-nijul/scam-sms-shield" className="hover:text-foreground">
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
