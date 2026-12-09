'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Clock, FileText, Package, Radio, Sparkles, Store } from 'lucide-react';
import {
  OwnerLeadsPanel,
  OwnerOrdersPanel,
  OwnerSettingsPanel,
  OwnerStatsCard,
} from '@/components/owner/owner-commerce-panels';
import { OwnerSeoPanel } from '@/components/owner/owner-seo-panel';
import { AiUsageWidget } from '@/components/owner/ai-usage-widget';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { OwnerAiEditor } from '@/components/owner/owner-ai-editor';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { auth } from '@/lib/api';
import type { SiteConfig } from '@/lib/site-config';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';
import { PaymentProviderSetupNotice } from '@/components/owner/payment-provider-setup-notice';
import { SuperuserStartOverControl } from '@/components/dashboard/superuser-start-over-control';
import { StorefrontOwnerNav } from '@/components/storefront/storefront-owner-nav';

type Overview = {
  productCount: number;
  postCount: number;
  configVersion: number;
  publishedAt?: string;
  brandColor: string;
};

type NavId = 'overview' | 'editor' | 'orders' | 'leads' | 'settings' | 'seo';

const VALID_TABS: NavId[] = ['overview', 'editor', 'orders', 'leads', 'settings', 'seo'];

function parseOwnerTab(value: string | undefined): NavId {
  if (value && VALID_TABS.includes(value as NavId)) return value as NavId;
  return 'overview';
}

export function OwnerDashboard({
  config,
  language,
  initialTab,
}: {
  config: SiteConfig;
  language: string;
  initialTab?: string;
}) {
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get('tab') ?? initialTab;
  const [nav, setNav] = useState<NavId>(parseOwnerTab(tabFromUrl));
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setNav(parseOwnerTab(searchParams.get('tab') ?? initialTab));
  }, [initialTab, searchParams]);

  const headers = useCallback(() => {
    const tokens = auth.getTokens();
    const companyId = localStorage.getItem('company_id');
    const h: Record<string, string> = {};
    if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
    if (companyId) h['X-Company-Id'] = companyId;
    return h;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/owner/overview', { headers: headers() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load overview');
        setOverview(data);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Overview unavailable');
      }
    })();
  }, [headers]);

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="mx-auto max-w-7xl px-4 pt-4">
        <SuperuserStartOverControl />
      </div>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <BrandMark color={config.brandColor} />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                Owner
              </p>
              <h1 className="text-lg font-semibold text-[var(--foreground)]">{config.name}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-1">
                <Store className="h-4 w-4" />
                <span className="hidden sm:inline">View site</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <Suspense fallback={null}>
        <StorefrontOwnerNav />
      </Suspense>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
          <PaymentProviderSetupNotice />
          {nav === 'overview' && (
            <>
              {loadError && (
                <p className="text-sm text-amber-600 dark:text-amber-400">{loadError}</p>
              )}
              <OverviewCards overview={overview} config={config} />
              <AiUsageRingLive language={language} size="lg" ownerHeaders={headers} className="mb-2" />
              <SiteResetControl chatLanguage={language} />
              <AiUsageWidget />
              <OwnerStatsCard />
            </>
          )}
          {nav === 'orders' && <OwnerOrdersPanel />}
          {nav === 'leads' && <OwnerLeadsPanel />}
          {nav === 'settings' && <OwnerSettingsPanel />}
          {nav === 'seo' && <OwnerSeoPanel />}
          {nav === 'editor' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-[var(--foreground)]">AI site editor</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Update copy, colours, products, and blog posts in plain language.
                  </p>
                </div>
                <AiUsageRingLive language={language} size="md" ownerHeaders={headers} />
              </div>
              <OwnerAiEditor language={language} ownerHeaders={headers} />
            </div>
          )}
      </main>
    </div>
  );
}

function BrandMark({ color }: { color: string }) {
  return (
    <span
      className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
      style={{ backgroundColor: color }}
    >
      SB
    </span>
  );
}

function OverviewCards({
  overview,
  config,
}: {
  overview: Overview | null;
  config: SiteConfig;
}) {
  const cards = [
    {
      label: 'Products',
      value: overview ? String(overview.productCount) : '—',
      icon: Package,
      hint: 'On your storefront',
    },
    {
      label: 'Blog posts',
      value: overview ? String(overview.postCount) : '—',
      icon: FileText,
      hint: 'Published',
    },
    {
      label: 'Site status',
      value: 'Live',
      icon: Radio,
      hint: config.companySlug,
    },
    {
      label: 'Last deploy',
      value: overview ? `v${overview.configVersion}` : `v${config.version}`,
      icon: Clock,
      hint: overview?.publishedAt
        ? new Date(overview.publishedAt).toLocaleString()
        : 'site-config version',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[var(--muted)]">{c.label}</CardTitle>
            <c.icon className="h-4 w-4 text-[var(--accent)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-[var(--foreground)]">{c.value}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{c.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}