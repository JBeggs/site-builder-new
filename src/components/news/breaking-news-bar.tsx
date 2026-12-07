import Link from 'next/link';

export function BreakingNewsBar({
  headline,
  brandColor,
  href,
}: {
  headline: string;
  brandColor: string;
  href?: string;
}) {
  if (!headline.trim()) return null;
  const inner = (
    <>
      <span className="font-bold uppercase tracking-wide">Breaking</span>
      <span className="truncate">{headline}</span>
    </>
  );
  return (
    <div className="border-b border-red-200 bg-red-50 text-sm text-red-900">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        {href ? (
          <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 hover:underline" style={{ color: brandColor }}>
            {inner}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">{inner}</div>
        )}
      </div>
    </div>
  );
}