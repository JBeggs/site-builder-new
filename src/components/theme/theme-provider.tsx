'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  resolveDarkMode,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/lib/theme/constants';

type ThemeContextValue = {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  resolvedDark: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    // ignore
  }
  return 'system';
}

function applyDomDark(isDark: boolean) {
  document.documentElement.classList.toggle('dark', isDark);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    typeof window !== 'undefined' ? readStoredPreference() : 'system'
  );
  const [resolvedDark, setResolvedDark] = useState(() =>
    typeof window !== 'undefined' ? resolveDarkMode(readStoredPreference()) : false
  );

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    const dark = resolveDarkMode(p);
    setResolvedDark(dark);
    applyDomDark(dark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, p);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const dark = resolveDarkMode(preference);
    setResolvedDark(dark);
    applyDomDark(dark);
  }, [preference]);

  useEffect(() => {
    if (preference !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const dark = mq.matches;
      setResolvedDark(dark);
      applyDomDark(dark);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [preference]);

  const value = useMemo(
    () => ({ preference, setPreference, resolvedDark }),
    [preference, setPreference, resolvedDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}