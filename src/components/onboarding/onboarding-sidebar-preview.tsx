'use client';

import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import type { FooterVariantId, HeaderVariantId, StoreLayoutId } from '@/lib/site-config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OnboardingLayoutThumbnail } from '@/components/onboarding/onboarding-layout-thumbnail';

export function OnboardingSidebarPreview({
  layout,
  primary,
  accent,
  headerVariant = 'balanced',
  footerVariant = 'standard',
}: {
  layout: StoreLayoutId;
  primary: string;
  accent?: string;
  headerVariant?: HeaderVariantId;
  footerVariant?: FooterVariantId;
}) {
  const entry = HOMEPAGE_LAYOUTS.find((l) => l.id === layout) ?? HOMEPAGE_LAYOUTS[0];
  const accentColor = accent || primary;

  return (
    <Card className="overflow-hidden border-[var(--border)] shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-[var(--foreground)]">Live preview</CardTitle>
        <p className="text-xs text-[var(--muted)]">
          {entry.label} · header & footer applied
        </p>
      </CardHeader>
      <CardContent>
        <OnboardingLayoutThumbnail
          layoutId={layout}
          colors={{ primary, accent: accentColor }}
          headerVariant={headerVariant}
          footerVariant={footerVariant}
          className="min-h-[200px]"
        />
        <div className="mt-2 flex gap-2">
          <span
            className="h-3 w-3 rounded-full border border-[var(--border)]"
            style={{ backgroundColor: primary }}
          />
          <span
            className="h-3 w-3 rounded-full border border-[var(--border)]"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      </CardContent>
    </Card>
  );
}