'use client';

import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import type { StoreLayoutId } from '@/lib/site-config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function OnboardingSidebarPreview({
  layout,
  primary,
  accent,
}: {
  layout: StoreLayoutId;
  primary: string;
  accent?: string;
}) {
  const entry = HOMEPAGE_LAYOUTS.find((l) => l.id === layout) ?? HOMEPAGE_LAYOUTS[0];
  const accentColor = accent || primary;

  return (
    <Card className="overflow-hidden border-[var(--border)] shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-[var(--foreground)]">Live preview</CardTitle>
        <p className="text-xs text-[var(--muted)]">{entry.label} · palette applied</p>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)] shadow-inner">
          <div className="flex items-center gap-2 px-3 py-2" style={{ backgroundColor: primary }}>
            <span className="h-2 w-2 rounded-full bg-white/90" />
            <span className="h-2 flex-1 rounded bg-white/30" />
          </div>
          <div className="p-3" style={{ backgroundColor: `${accentColor}18` }}>
            {entry.preview.hero === 'split' ? (
              <div className="mb-2 grid grid-cols-2 gap-2">
                <div className="h-10 rounded-lg" style={{ backgroundColor: `${primary}55` }} />
                <div className="h-10 rounded-lg bg-[var(--muted)]/15" />
              </div>
            ) : (
              <div
                className={cn(
                  'mb-2 rounded-lg',
                  entry.id === 'bold' ? 'h-12' : 'h-8',
                  entry.preview.hero === 'left' ? 'mr-8' : 'mx-4'
                )}
                style={{ backgroundColor: `${primary}66` }}
              />
            )}
            <div
              className={cn(
                'grid gap-1.5',
                entry.preview.density === 'dense'
                  ? 'grid-cols-4'
                  : entry.preview.density === 'airy'
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              )}
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className={cn('h-8', entry.preview.cardRadius)}
                  style={{
                    backgroundColor: i % 3 === 0 ? `${accentColor}33` : 'var(--muted)',
                    opacity: i % 3 === 0 ? 1 : 0.25,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <span className="h-3 w-3 rounded-full border border-[var(--border)]" style={{ backgroundColor: primary }} />
          <span className="h-3 w-3 rounded-full border border-[var(--border)]" style={{ backgroundColor: accentColor }} />
        </div>
      </CardContent>
    </Card>
  );
}