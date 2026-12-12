'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'storefront_cookie_ack';
const COOKIE_PAD_VAR = '--storefront-cookie-pad';

function setCookiePad(pixels: string | null) {
  if (typeof document === 'undefined') return;
  if (!pixels) {
    document.documentElement.style.removeProperty(COOKIE_PAD_VAR);
    return;
  }
  document.documentElement.style.setProperty(COOKIE_PAD_VAR, pixels);
}

export function HouseCookieBanner({ showPrivacyLink }: { showPrivacyLink: boolean }) {
  const [visible, setVisible] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(STORAGE_KEY) === '1') {
      setCookiePad(null);
      return;
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible || !barRef.current) {
      setCookiePad(null);
      return;
    }
    const el = barRef.current;
    const syncPad = () => setCookiePad(`${el.offsetHeight}px`);
    syncPad();
    const ro = new ResizeObserver(syncPad);
    ro.observe(el);
    return () => {
      ro.disconnect();
      setCookiePad(null);
    };
  }, [visible]);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
    setCookiePad(null);
  };

  return (
    <div
      ref={barRef}
      data-testid="storefront-cookie-banner"
      className="fixed bottom-0 left-0 right-0 z-[60] border-t border-[var(--border)] bg-[var(--surface-elevated)]/98 px-3 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] backdrop-blur-sm sm:px-4 sm:py-2.5 dark:shadow-[0_-6px_28px_rgba(0,0,0,0.45)]"
      role="dialog"
      aria-label="Cookie notice"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-xs leading-snug text-[var(--muted)] sm:text-sm">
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
          type="button"
          size="sm"
          className="min-h-11 shrink-0 self-start sm:self-center"
          data-testid="storefront-cookie-dismiss"
          onClick={dismiss}
        >
          Got it
        </Button>
      </div>
    </div>
  );
}