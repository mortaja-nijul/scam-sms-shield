"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useT } from "@/components/lang-toggle";
import { Button } from "@/components/ui/button";
import { THEME_STORAGE_KEY } from "@/lib/theme";

// The class on <html> is the source of truth. THEME_SCRIPT in lib/theme.ts
// sets it before the page paints, so the page never flashes the wrong theme.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function isDark() {
  return document.documentElement.classList.contains("dark");
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => true);
  const t = useT();

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Private browsing can block storage; the switch still works for now.
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={
        dark ? t("Switch to light theme", "লাইট থিমে যান") : t("Switch to dark theme", "ডার্ক থিমে যান")
      }
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
