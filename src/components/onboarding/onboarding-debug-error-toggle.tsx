'use client';

import { useState } from 'react';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { formatOnboardingDebugErrorLine } from '@/lib/onboarding/onboarding-debug-client';

export function OnboardingDebugErrorToggle({
  showDebugErrors,
  debug,
}: {
  showDebugErrors: boolean;
  debug?: OnboardingClientDebugError | null;
}) {
  const [open, setOpen] = useState(false);
  if (!showDebugErrors || !debug) return null;
  const line = formatOnboardingDebugErrorLine(debug);
  if (!line) return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        className="text-xs font-medium text-[var(--muted)] underline-offset-2 hover:underline"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? 'Hide technical details' : 'Show technical details'}
      </button>
      {open ? (
        <p className="mt-1 font-mono text-xs leading-snug text-[var(--muted)]">{line}</p>
      ) : null}
    </div>
  );
}