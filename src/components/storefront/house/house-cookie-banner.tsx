'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'storefront_cookie_ack';

export function HouseCookieBanner({ showPrivacyLink }: { showPrivacyLink: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(STORAGE_KEY) === '1') return;
    setVisible(true);
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[60] border-t border-[var(--border)] bg-[var(--surface-elevated)]/95 p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur-sm dark:shadow-[0_-10px_40px_rgba(0,0,0,0.55)]"
      role="dialog"
      aria-label="Cookie notice"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[var(--muted)]">
          We use essential cookies to run this shop
          {showPrivacyLink ? (
            <>
              {' '}
              and optional analytics if enabled. See our{' '}
              <Link href="/privacy" className="font-medium text-[var(--foreground)] underline">
                privacy policy
              </Link>
              .
            </>
          ) : (
            '.'
          )}
        </p>
        <Button
          size="sm"
          className="shrink-0"
          onClick={() => {
            localStorage.setItem(STORAGE_KEY, '1');
            setVisible(false);
          }}
        >
          Got it
        </Button>
      </div>
    </div>
  );
}