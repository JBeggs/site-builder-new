'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { announcementTextForSite } from '@/lib/storefront/storefront-settings';
import { utilityBarLinks } from '@/lib/storefront/storefront-site';

function dismissKey(slug: string): string {
  return `storefront-announcement-dismissed:${slug}`;
}

export function AnnouncementBar({ config }: { config: SiteConfig }) {
  const lang = storefrontLang(config);
  const slug = config.companySlug;
  const message = announcementTextForSite(config);
  const utility = utilityBarLinks(config);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setDismissed(localStorage.getItem(dismissKey(slug)) === '1');
  }, [slug]);

  if (!message && utility.length === 0) return null;
  if (dismissed && utility.length === 0) return null;
  if (dismissed && utility.length > 0) {
    return <UtilityBarRow config={config} />;
  }

  return (
    <div className="border-b border-[var(--border)] bg-[var(--accent-soft)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-[10px] sm:text-xs text-[var(--foreground)]">
        <p className="min-w-0 flex-1 truncate font-medium">{message}</p>
        <div className="flex shrink-0 items-center gap-3">
          <nav className="hidden items-center gap-4 sm:flex">
            {utility.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-6 min-w-6 items-center justify-center font-medium text-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            data-testid="storefront-announcement-dismiss"
            aria-label={sfString(lang, 'announcementDismiss')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            onClick={() => {
              localStorage.setItem(dismissKey(slug), '1');
              setDismissed(true);
            }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function UtilityBarRow({ config }: { config: SiteConfig }) {
  const utility = utilityBarLinks(config);
  if (!utility.length) return null;
  return (
    <div className="border-b border-[var(--border)] bg-[var(--accent-soft)]">
      <div className="mx-auto flex max-w-6xl justify-end px-4 py-1.5 text-[10px] sm:text-xs">
        <nav className="flex items-center gap-4">
          {utility.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-6 min-w-6 items-center justify-center font-medium text-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}