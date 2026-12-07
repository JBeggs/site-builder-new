'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

type SearchHit = { slug: string; title: string; excerpt: string };

export default function NewsSearchPage() {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  const canSearch = useMemo(() => q.trim().length >= 2, [q]);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!canSearch) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/news/search?q=${encodeURIComponent(q.trim())}`);
      const data = (await res.json()) as { results: SearchHit[] };
      setHits(data.results || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Search</h1>
      <form onSubmit={runSearch} className="mt-4 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search headlines…"
          className="flex-1 rounded-lg border px-3 py-2"
        />
        <button type="submit" className="rounded-lg bg-[var(--foreground)] px-4 py-2 text-[var(--background)]">
          {loading ? '…' : 'Search'}
        </button>
      </form>
      <ul className="mt-6 space-y-3">
        {hits.map((h) => (
          <li key={h.slug}>
            <Link href={`/articles/${h.slug}`} className="font-medium hover:underline">
              {h.title}
            </Link>
            <p className="text-sm text-[var(--muted)]">{h.excerpt}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}