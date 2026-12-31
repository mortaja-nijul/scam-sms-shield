import type { Bilingual } from "./types";

// Names for the category ids the API returns, as in backend/app/engine/catalog.py.
export const CATEGORY_NAMES: Record<string, Bilingual> = {
  fake_prize: { en: "Fake Prize / Lottery", bn: "ভুয়া পুরস্কার / লটারি" },
  otp_theft: { en: "OTP / PIN Theft", bn: "ওটিপি / পিন চুরি" },
  wrong_transfer: { en: "Fake Cash-In / Wrong Transfer", bn: "ভুয়া ক্যাশ-ইন / ভুল ট্রান্সফার" },
  account_block: { en: "Urgent Account Block Threat", bn: "একাউন্ট বন্ধের হুমকি" },
  malicious_link: { en: "Malicious Link / Fake App", bn: "ক্ষতিকর লিংক / ভুয়া অ্যাপ" },
  govt_aid: { en: "Fake Govt Aid / Stipend", bn: "ভুয়া সরকারি ভাতা / উপবৃত্তি" },
  legitimate: { en: "Legitimate", bn: "বৈধ মেসেজ" },
  promotional: { en: "Promotional offer", bn: "প্রচারমূলক অফার" },
  unclear: { en: "Unclear, take care", bn: "অস্পষ্ট, সাবধান থাকুন" },
};

export function categoryName(id: string): Bilingual {
  const fallback = id.replaceAll("_", " ");
  return CATEGORY_NAMES[id] ?? { en: fallback, bn: fallback };
}
