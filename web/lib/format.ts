import { dateLocale, type Lang } from "./i18n";

export function formatDateTime(iso: string, lang: Lang = "en"): string {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDay(iso: string, lang: Lang = "en"): string {
  return new Intl.DateTimeFormat(dateLocale(lang), {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}
