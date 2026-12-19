import { isTheme, type Theme } from './themes';
export type Locale = 'en' | 'ar';
export interface Preferences {
  locale: Locale;
  theme: Theme;
  saved: string[];
  lastPlayed?: string;
}

const KEY = 'yumes.preferences.v1';
export function loadPreferences(): Preferences {
  const fallback: Preferences = {
    locale: navigator.language.startsWith('ar') ? 'ar' : 'en',
    theme: 'dark',
    saved: [],
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      locale: raw.locale === 'ar' || raw.locale === 'en' ? raw.locale : fallback.locale,
      theme: isTheme(raw.theme) ? raw.theme : raw.theme === 'solar' ? 'light' : fallback.theme,
      lastPlayed: typeof raw.lastPlayed === 'string' ? raw.lastPlayed : undefined,
      saved: Array.isArray(raw.saved)
        ? raw.saved.filter((id: unknown): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}
export function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // Private browsing or storage disabled.
  }
}
