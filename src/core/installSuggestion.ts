const KEY = 'yumes-install-suggestion-dismissed';
const REMIND_AFTER = 7 * 24 * 60 * 60 * 1000;

export function isInstallSuggestionDismissed(now = Date.now()): boolean {
  try {
    const saved = Number(localStorage.getItem(KEY));
    return Number.isFinite(saved) && saved > 0 && now >= saved && now - saved < REMIND_AFTER;
  } catch {
    return false;
  }
}

export function dismissInstallSuggestion() {
  try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage unavailable */ }
}
