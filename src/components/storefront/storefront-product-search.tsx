'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StorefrontProductSearch({
  className,
  inputId,
  placeholder = 'Search products',
}: {
  className?: string;
  inputId?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const submit = useCallback(
    (raw: string) => {
      const q = raw.trim();
      router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    },
    [router]
  );

  return (
    <form
      className={cn('flex min-w-0 flex-1 items-center gap-2', className)}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit(query);
      }}
    >
      <label htmlFor={inputId || 'storefront-product-search'} className="sr-only">
        Search products
      </label>
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
          aria-hidden
        />
        <input
          id={inputId || 'storefront-product-search'}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        />
      </div>
      <button
        type="submit"
        className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      >
        Search
      </button>
    </form>
  );
}