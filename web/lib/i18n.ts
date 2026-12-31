// The interface language. The choice lives in localStorage and on <html
// data-lang>, which a small script in the layout sets before the page paints.
// Static text is rendered in both languages and CSS shows one (see <L>), so
// switching never flashes the wrong language and pages stay static.

export type Lang = "en" | "bn";

export const LANG_STORAGE_KEY = "sss-lang";

export const LANG_SCRIPT = `try{if(localStorage.getItem("${LANG_STORAGE_KEY}")==="bn"){var h=document.documentElement;h.dataset.lang="bn";h.lang="bn"}}catch(e){}`;

export function pick<T>(lang: Lang, en: T, bn: T): T {
  return lang === "bn" ? bn : en;
}

export function dateLocale(lang: Lang): string {
  return lang === "bn" ? "bn-BD" : "en-GB";
}
