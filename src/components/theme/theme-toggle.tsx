'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from './theme-provider';
import { cn } from '@/lib/utils';

export function ThemeToggle({
  className,
  compact,
}: {
  className?: string;
  /** Slightly larger 44px touch target (e.g. onboarding mobile header). */
  compact?: boolean;
}) {
  const { resolvedDark, toggleTheme } = useTheme();
  const label = resolvedDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      aria-label={label}
      onClick={toggleTheme}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-sm transition-colors hover:bg-[var(--accent-soft)]',
        compact ? 'h-11 w-11' : 'p-2',
        className
      )}
    >
      {resolvedDark ? (
        <Sun className="h-4 w-4" aria-hidden />
      ) : (
        <Moon className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}