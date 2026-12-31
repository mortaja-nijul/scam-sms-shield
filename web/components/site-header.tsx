"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LangToggle, useT } from "@/components/lang-toggle";
import { L } from "@/components/l";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const NAV_LINKS = [
  { href: "/scan", label: "Scanner", bn: "স্ক্যানার" },
  { href: "/dashboard", label: "Dashboard", bn: "ড্যাশবোর্ড" },
  { href: "/history", label: "History", bn: "ইতিহাস" },
  { href: "/learn", label: "Learn", bn: "শিখুন" },
  { href: "/about", label: "About", bn: "প্রকল্প সম্পর্কে" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const t = useT();

  return (
    <header className="border-border bg-background/85 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold" onClick={() => setOpen(false)}>
          <Logo />
          <L en="Scam SMS Shield" bn="স্ক্যাম এসএমএস শিল্ড" />
        </Link>
        <nav aria-label={t("Main", "প্রধান")} className="ml-auto hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "text-muted hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors",
                pathname === link.href && "bg-panel-2 text-foreground",
              )}
            >
              <L en={link.label} bn={link.bn} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <LangToggle />
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? t("Close menu", "মেনু বন্ধ করুন") : t("Open menu", "মেনু খুলুন")}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label={t("Main", "প্রধান")}
          className="border-border border-t px-4 py-2 md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "block rounded-md px-3 py-2.5 text-sm",
                pathname === link.href ? "bg-panel-2 text-foreground" : "text-muted",
              )}
            >
              <L en={link.label} bn={link.bn} />
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
