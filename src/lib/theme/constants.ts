export const THEME_STORAGE_KEY = 'sitebuilder-theme';

export type ThemePreference = 'system' | 'light' | 'dark';

export function resolveDarkMode(preference: ThemePreference): boolean {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}