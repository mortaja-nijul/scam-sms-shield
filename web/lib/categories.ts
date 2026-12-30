// Names for the category ids the API returns, as in backend/app/engine/catalog.py.
export const CATEGORY_NAMES: Record<string, string> = {
  fake_prize: "Fake Prize / Lottery",
  otp_theft: "OTP / PIN Theft",
  wrong_transfer: "Fake Cash-In / Wrong Transfer",
  account_block: "Urgent Account Block Threat",
  malicious_link: "Malicious Link / Fake App",
  govt_aid: "Fake Govt Aid / Stipend",
  legitimate: "Legitimate",
  promotional: "Promotional offer",
  unclear: "Unclear, take care",
};

export function categoryName(id: string): string {
  return CATEGORY_NAMES[id] ?? id.replaceAll("_", " ");
}
