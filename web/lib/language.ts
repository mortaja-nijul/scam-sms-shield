import type { LanguageChoice } from "./types";

export type Language = Exclude<LanguageChoice, "auto">;

// A light copy of the backend's language detector, for the live badge while
// typing. The API's own answer replaces it after a check.
const BANGLISH = new Set(
  (
    "ami amar amake amra apni apnar apnake tumi tomar tomake tui tor ki keno kothay kobe kemon " +
    "ache achen achi ase ashe nai nei hobe hoye hoyeche hoise jabe jabi korun koren korbo korte kore koris koro din den " +
    "dao dite diye dise disi bolun bolen bolo bolse bolchi pathan pathao pathiye pathaisi ferot ekhon ekhoni ajke aj kal " +
    "bhai vai apu dost ammu abbu bashay bari theke moddhe jonno ekta ekti ar na naki onek ektu khub taratari vul bhul doya " +
    "plz jitese jitechen jitsechen ovinondon puroskar bijoyi grahok priyo bondho jogajog sorkari vata upobritti onudan pete " +
    "paben nin gese geche chole gula ta ti er ke lagbe kora jayni ekhane hocche jan"
  ).split(" "),
);

export function detectLanguage(text: string): Language | null {
  const bangla = (text.match(/[\u0980-\u09FF]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  if (!bangla && !latin) return null;
  if (bangla >= latin * 0.6) return "bangla";
  const words =
    text
      .replace(/\S+\.\S+/g, " ")
      .toLowerCase()
      .match(/[a-z]+/g) ?? [];
  const hits = words.filter((w) => w.length > 1 && BANGLISH.has(w)).length;
  return hits >= 2 && hits / words.length >= 0.18 ? "banglish" : "english";
}

export const LANGUAGE_NAMES: Record<Language, { en: string; bn: string }> = {
  bangla: { en: "Bangla", bn: "বাংলা" },
  english: { en: "English", bn: "ইংরেজি" },
  banglish: { en: "Banglish", bn: "বাংলিশ" },
};
