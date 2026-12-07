'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { StoreLayoutId } from '@/lib/site-config';
import { cn } from '@/lib/utils';

export type LayoutThumbnailColors = {
  primary: string;
  accent: string;
};

/** Mini full-page homepage wireframes for the layout picker (matches storefront layout families). */
export function OnboardingLayoutThumbnail({
  layoutId,
  colors,
  className,
}: {
  layoutId: StoreLayoutId;
  colors: LayoutThumbnailColors;
  className?: string;
}) {
  const { primary, accent } = colors;
  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)]',
        className
      )}
      aria-hidden
    >
      {layoutId === 'modern' && <ModernMini primary={primary} accent={accent} />}
      {layoutId === 'bold' && <BoldMini primary={primary} accent={accent} />}
      {layoutId === 'minimal' && <MinimalMini primary={primary} accent={accent} />}
      {layoutId === 'classic' && <ClassicMini primary={primary} accent={accent} />}
      {layoutId === 'grid' && <GridMini primary={primary} accent={accent} />}
      {layoutId === 'story' && <StoryMini primary={primary} accent={accent} />}
    </div>
  );
}

function MiniNav({
  primary,
  thin,
}: {
  primary: string;
  thin?: boolean;
}) {
  if (thin) {
    return (
      <ShellHeader className="flex items-center justify-between border-b border-[var(--border)] px-1.5 py-0.5">
        <span className="h-1 w-3 rounded bg-[var(--foreground)]/40" />
        <span className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-0.5 w-2 rounded bg-[var(--muted)]/50" />
          ))}
        </span>
      </ShellHeader>
    );
  }
  return (
    <ShellHeader
      className="flex items-center justify-between px-1.5 py-1"
      style={{ backgroundColor: primary }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
      <span className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-0.5 w-2 rounded bg-white/70" />
        ))}
      </span>
    </ShellHeader>
  );
}

function MiniFooter({ columns }: { columns?: boolean }) {
  return (
    <footer className="mt-auto border-t border-[var(--border)] px-1.5 py-1">
      {columns ? (
        <div className="grid grid-cols-3 gap-0.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-0.5 w-full rounded bg-[var(--muted)]/35" />
          ))}
        </div>
      ) : (
        <span className="mx-auto block h-0.5 w-1/2 rounded bg-[var(--muted)]/30" />
      )}
    </footer>
  );
}

function ShellHeader({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <header className={className} style={style}>
      {children}
    </header>
  );
}

function ModernMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <>
      <MiniNav primary={primary} />
      <ShellMain className="flex flex-1 flex-col gap-1.5 p-1.5">
        <div className="space-y-0.5 text-center">
          <span className="mx-auto block h-1 w-2/3 rounded bg-[var(--foreground)]/25" />
          <span className="mx-auto block h-0.5 w-1/2 rounded bg-[var(--muted)]/40" />
        </div>
        <MiniCta color={primary} />
        <div className="grid flex-1 grid-cols-2 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex flex-col gap-0.5 rounded-lg border border-[var(--border)] p-1 shadow-sm"
              style={{ backgroundColor: `${accent}14` }}
            >
              <div className="aspect-[4/3] rounded-md bg-[var(--muted)]/20" />
              <span className="h-0.5 w-2/3 rounded bg-[var(--foreground)]/20" />
            </div>
          ))}
        </div>
      </ShellMain>
      <MiniFooter />
    </>
  );
}

function BoldMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <>
      <MiniNav primary={primary} />
      <ShellMain className="flex flex-1 flex-col">
        <div
          className="flex flex-[1.1] flex-col justify-end gap-1 px-2 pb-2 pt-3 shadow-inner"
          style={{
            background: `linear-gradient(135deg, ${primary} 0%, ${accent}99 100%)`,
          }}
        >
          <span className="h-1.5 w-4/5 rounded bg-white/90" />
          <span className="h-1 w-3/5 rounded bg-white/70" />
          <span
            className="mt-0.5 inline-block h-1.5 w-8 rounded-full bg-white px-1 text-[0px]"
            title="CTA"
          />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-1 p-1.5">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="rounded-xl p-1 shadow-md"
              style={{ backgroundColor: `${accent}22` }}
            >
              <div className="aspect-square rounded-lg bg-[var(--muted)]/25" />
            </div>
          ))}
        </div>
      </ShellMain>
      <MiniFooter />
    </>
  );
}

function MinimalMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <>
      <MiniNav primary={primary} thin />
      <ShellMain className="flex flex-1 flex-col gap-2 px-2 py-3">
        <span className="h-0.5 w-1/4 rounded bg-[var(--foreground)]/30" />
        <span className="h-1 w-3/5 rounded bg-[var(--foreground)]/20" />
        <span className="h-0.5 w-full rounded bg-[var(--border)]" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-0.5 border-b border-[var(--border)] pb-1.5">
            <span className="block h-0.5 w-full rounded bg-[var(--muted)]/35" />
            <span className="block h-0.5 w-4/5 rounded bg-[var(--muted)]/25" />
          </div>
        ))}
        <div className="mt-auto grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div key={i} className="border-b border-[var(--border)] pb-1">
              <div className="mb-0.5 aspect-[3/2] bg-[var(--muted)]/15" />
              <span className="block h-0.5 w-1/2 rounded" style={{ backgroundColor: `${primary}55` }} />
            </div>
          ))}
        </div>
      </ShellMain>
      <MiniFooter />
    </>
  );
}

function ClassicMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <>
      <MiniNav primary={primary} />
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        <span className="h-0.5 w-1/3 rounded bg-[var(--muted)]/40" />
        <ImgGrid
          cols={4}
          rows={2}
          gap="gap-0.5"
          cardClass="rounded-sm border border-[var(--border)]"
          showPrice
          primary={primary}
          accent={accent}
        />
      </ShellMain>
      <MiniFooter columns />
    </>
  );
}

function GridMini({ primary, accent }: LayoutThumbnailColors) {
  const tiles = [
    { h: 'h-6', col: 0 },
    { h: 'h-3', col: 0 },
    { h: 'h-4', col: 1 },
    { h: 'h-5', col: 1 },
    { h: 'h-3', col: 2 },
    { h: 'h-5', col: 2 },
  ];
  return (
    <>
      <MiniNav primary={primary} />
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        <SplitHeroMini primary={primary} accent={accent} />
        <div className="grid flex-1 grid-cols-3 gap-0.5">
          {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col gap-0.5">
              {tiles
                .filter((t) => t.col === col)
                .map((t, i) => (
                  <div
                    key={i}
                    className={cn('w-full rounded-md', t.h)}
                    style={{ backgroundColor: i % 2 ? `${accent}33` : `${primary}28` }}
                  />
                ))}
            </div>
          ))}
        </div>
      </ShellMain>
      <MiniFooter />
    </>
  );
}

function StoryMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <>
      <MiniNav primary={primary} />
      <ShellMain className="flex flex-1 flex-col gap-1 p-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              'flex flex-1 items-stretch gap-1 rounded-lg border-l-2 p-0.5',
              i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'
            )}
            style={{ borderColor: primary }}
          >
            <div
              className="min-h-[14px] w-2/5 rounded-md"
              style={{ backgroundColor: i % 2 ? `${accent}40` : `${primary}35` }}
            />
            <div className="flex flex-1 flex-col justify-center gap-0.5 py-0.5">
              <span className="h-0.5 w-full rounded bg-[var(--foreground)]/25" />
              <span className="h-0.5 w-4/5 rounded bg-[var(--muted)]/35" />
              <span className="h-0.5 w-3/5 rounded bg-[var(--muted)]/25" />
            </div>
          </div>
        ))}
      </ShellMain>
      <MiniFooter />
    </>
  );
}

function ShellMain({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <main className={cn('min-h-0', className)}>{children}</main>;
}

function MiniCta({ color }: { color: string }) {
  return (
    <span
      className="mx-auto block h-1.5 w-10 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}

function SplitHeroMini({ primary, accent }: LayoutThumbnailColors) {
  return (
    <div className="grid h-5 grid-cols-2 gap-0.5">
      <div className="rounded bg-[var(--muted)]/20" />
      <div className="rounded" style={{ backgroundColor: `${accent}55` }} />
    </div>
  );
}

function ImgGrid({
  cols,
  rows,
  gap,
  cardClass,
  showPrice,
  primary,
  accent,
}: {
  cols: number;
  rows: number;
  gap: string;
  cardClass: string;
  showPrice?: boolean;
  primary: string;
  accent: string;
}) {
  const count = cols * rows;
  return (
    <div className={cn('grid flex-1', gap)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn('flex flex-col', cardClass)}>
          <div
            className="aspect-square w-full bg-[var(--muted)]/22"
            style={{ backgroundColor: i % 3 === 0 ? `${primary}20` : undefined }}
          />
          {showPrice && (
            <span
              className="mt-0.5 h-0.5 w-2/3 rounded"
              style={{ backgroundColor: `${accent}88` }}
            />
          )}
        </div>
      ))}
    </div>
  );
}