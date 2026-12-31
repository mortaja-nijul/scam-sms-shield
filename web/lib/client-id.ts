// A random id for this browser, kept in localStorage. The API stores only a
// SHA-256 of it, so it keeps one browser's history apart from another's
// without knowing who anyone is.
const KEY = "sss-client-id";
const SAVE_KEY = "sss-save-history";

export function getClientId(): string | null {
  try {
    let id = localStorage.getItem(KEY);
    if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null; // storage is blocked, so history is off
  }
}

export function getSavePreference(): boolean {
  try {
    // Saving is opt-in: nothing is kept until the person turns it on.
    return localStorage.getItem(SAVE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSavePreference(save: boolean): void {
  try {
    localStorage.setItem(SAVE_KEY, save ? "on" : "off");
  } catch {
    // Nothing to keep if storage is blocked.
  }
}
