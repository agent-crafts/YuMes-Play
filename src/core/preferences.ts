import { isTheme, type Theme } from './themes';
export type Locale = 'en' | 'ar';
export interface Preferences {
  locale: Locale;
  languageSelected?: boolean;
  theme: Theme;
  saved: string[];
  lastPlayed?: string;
  playedRoutes?: Record<string, string>;
}

const KEY = 'yumes.preferences.v1';
export function loadPreferences(): Preferences {
  const fallback: Preferences = {
    locale: 'ar',
    theme: 'dark',
    saved: [],
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      locale: raw.languageSelected === true && raw.locale === 'en' ? 'en' : 'ar',
      languageSelected: raw.languageSelected === true,
      theme: isTheme(raw.theme) ? raw.theme : raw.theme === 'solar' ? 'light' : fallback.theme,
      lastPlayed: typeof raw.lastPlayed === 'string' ? raw.lastPlayed : undefined,
      playedRoutes: raw.playedRoutes && typeof raw.playedRoutes === 'object'
        ? Object.fromEntries(Object.entries(raw.playedRoutes).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
        : {},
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
