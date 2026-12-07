'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type QuickOption = {
  label: string;
  description?: string;
};

type ChatQuickOptionsProps = {
  hint: string;
  options: QuickOption[];
  variant?: 'chips' | 'cards';
  className?: string;
  onPick: (message: string) => void;
  disabled?: boolean;
  /** Maps display label to message sent (defaults to label) */
  resolveMessage?: (label: string) => string;
};

export function ChatQuickOptions({
  hint,
  options,
  variant = 'chips',
  onPick,
  disabled,
  resolveMessage,
  className,
}: ChatQuickOptionsProps) {
  const pickedRef = useRef(false);

  useEffect(() => {
    if (!disabled) pickedRef.current = false;
  }, [disabled]);

  if (!options.length) return null;

  const send = (label: string) => {
    if (disabled || pickedRef.current) return;
    pickedRef.current = true;
    const msg = resolveMessage ? resolveMessage(label) : label;
    if (msg) onPick(msg);
  };

  return (
    <div className={cn('space-y-2 border-t border-[var(--border)]/70 px-4 py-3', className)}>
      {hint ? (
        <p className="text-xs font-medium text-[var(--muted)]">{hint}</p>
      ) : null}
      {variant === 'cards' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((opt, i) => (
            <button
              key={`${opt.label}-${opt.description || ''}-${i}`}
              type="button"
              disabled={disabled}
              onClick={() => send(opt.label)}
              className={cn(
                'rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-sm shadow-sm transition-all',
                'hover:border-indigo-200 hover:bg-indigo-50/50 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/30',
                'focus:outline-none focus:ring-2 focus:ring-[var(--ring)]',
                disabled && 'pointer-events-none opacity-50'
              )}
            >
              <span className="font-medium text-[var(--foreground)]">{opt.label}</span>
              {opt.description && (
                <span className="mt-0.5 block text-xs text-[var(--muted)]">{opt.description}</span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((opt, i) => (
            <button
              key={`${opt.label}-${i}`}
              type="button"
              disabled={disabled}
              onClick={() => send(opt.label)}
              className={cn(
                'rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-xs font-medium shadow-sm',
                'text-[var(--foreground)] hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-900/60 dark:bg-[var(--surface)]',
                'focus:outline-none focus:ring-2 focus:ring-[var(--ring)]',
                disabled && 'pointer-events-none opacity-50'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}