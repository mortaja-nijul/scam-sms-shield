"use client";

import { Languages } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { LANG_STORAGE_KEY, type Lang, pick } from "@/lib/i18n";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  return () => observer.disconnect();
}

function readLang(): Lang {
  return document.documentElement.dataset.lang === "bn" ? "bn" : "en";
}

export function setLang(next: Lang) {
  const root = document.documentElement;
  if (next === "bn") root.dataset.lang = "bn";
  else delete root.dataset.lang;
  root.lang = next;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Storage can be blocked; the switch still works until the page reloads.
  }
}

/** The current interface language, for strings that cannot use <L>. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, readLang, () => "en");
}

/** Picks the English or Bangla string for the current language. */
export function useT() {
  const lang = useLang();
  return useCallback(<T,>(en: T, bn: T) => pick(lang, en, bn), [lang]);
}

export function LangToggle() {
  const lang = useLang();
  const next: Lang = lang === "bn" ? "en" : "bn";
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLang(next)}
      aria-label={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
      lang={next}
      className="gap-1.5 px-2.5"
    >
      <Languages aria-hidden />
      <span>{lang === "bn" ? "English" : "বাংলা"}</span>
    </Button>
  );
}
