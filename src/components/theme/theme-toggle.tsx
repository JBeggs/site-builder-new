'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './theme-provider';
import type { ThemePreference } from '@/lib/theme/constants';
import { cn } from '@/lib/utils';

const MODES: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'dark', label: 'Dark', icon: Moon },
];

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme();

  return (
    <div
      className={cn(
        'inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 shadow-sm',
        className
      )}
      role="group"
      aria-label="Colour theme"
    >
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          title={label}
          aria-pressed={preference === id}
          onClick={() => setPreference(id)}
          className={cn(
            'rounded-md p-2 text-[var(--muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--foreground)]',
            preference === id &&
              'bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm ring-1 ring-[var(--ring)]/40'
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}