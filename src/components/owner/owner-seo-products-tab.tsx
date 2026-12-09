'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OwnerSeoProductFields } from '@/components/owner/owner-seo-product-fields';
import { ownerFetch } from '@/lib/owner/owner-fetch';
import type { SiteConfig } from '@/lib/site-config';
import {
  productHasCustomSeoOverride,
  resolveProductSeo,
  type ProductSeoEntry,
} from '@/lib/seo/page-seo';

export type OwnerSeoProductRow = {
  id: string;
  name: string;
  slug: string;
  price: string;
  description: string;
  imageUrls: string[];
};

const ownerJsonHeaders = { 'Content-Type': 'application/json' };

export function OwnerSeoProductsTab({
  products,
  productSeo,
  onProductSeoChange,
  businessName,
  configForPreview,
}: {
  products: OwnerSeoProductRow[];
  productSeo: Record<string, ProductSeoEntry>;
  onProductSeoChange: (next: Record<string, ProductSeoEntry>) => void;
  businessName: string;
  configForPreview: SiteConfig;
}) {
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }, [products, query]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://yoursite.example';

  async function saveProduct(productId: string) {
    setSaveError(null);
    setSavingId(productId);
    try {
      const res = await ownerFetch('/api/owner/seo', {
        method: 'PATCH',
        headers: ownerJsonHeaders,
        body: JSON.stringify({ productSeo: { [productId]: productSeo[productId] || {} } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSavingId(null);
    }
  }

  async function suggestFor(productId: string) {
    setSuggestError(null);
    setSuggestingId(productId);
    try {
      const res = await ownerFetch('/api/owner/seo/suggest', {
        method: 'POST',
        headers: ownerJsonHeaders,
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Suggest failed');
      onProductSeoChange({
        ...productSeo,
        [productId]: {
          ...productSeo[productId],
          title: data.title,
          description: data.metaDescription,
        },
      });
    } catch (e) {
      setSuggestError(e instanceof Error ? e.message : 'AI suggest failed');
    } finally {
      setSuggestingId(null);
    }
  }

  function setEntry(productId: string, patch: Partial<ProductSeoEntry>) {
    onProductSeoChange({
      ...productSeo,
      [productId]: { ...productSeo[productId], ...patch },
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-[var(--muted)]">
        Override SEO for each product page. Leave fields blank to use your catalog templates for{' '}
        {businessName || 'your shop'}.
      </p>
      <Input
        label="Search products"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Name or URL slug"
      />
      {saveError ? (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {saveError}
        </p>
      ) : null}
      {!filtered.length ? (
        <p className="text-sm text-[var(--muted)]">No products match your search.</p>
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
          {filtered.map((product) => {
            const entry = productSeo[product.id] || {};
            const custom = productHasCustomSeoOverride(entry);
            const resolved = resolveProductSeo(configForPreview, {
              id: product.id,
              name: product.name,
              description: product.description,
              price: product.price,
              image: product.imageUrls[0],
              images: product.imageUrls,
            });
            const previewTitle = entry.title?.trim() || resolved.title;
            const previewDescription = entry.description?.trim() || resolved.description;
            const open = expandedId === product.id;

            return (
              <li key={product.id} className="bg-[var(--surface)]">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-3 text-left text-sm hover:bg-[var(--accent-soft)]/40"
                  onClick={() => setExpandedId(open ? null : product.id)}
                >
                  {open ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                  )}
                  <span className="min-w-0 flex-1 font-medium text-[var(--foreground)]">
                    {product.name}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      custom
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'bg-[var(--background)] text-[var(--muted)]'
                    }`}
                  >
                    {custom ? 'Custom override' : 'Template'}
                  </span>
                </button>
                {open ? (
                  <div className="space-y-3 border-t border-[var(--border)] px-3 pb-4 pt-2">
                    <OwnerSeoProductFields
                      entry={entry}
                      imageUrls={product.imageUrls}
                      previewTitle={previewTitle}
                      previewDescription={previewDescription}
                      previewUrl={`${origin}/shop/${product.slug}`}
                      onChange={(patch) => setEntry(product.id, patch)}
                      onSuggest={() => void suggestFor(product.id)}
                      suggesting={suggestingId === product.id}
                      suggestError={expandedId === product.id ? suggestError : null}
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingId === product.id}
                      isLoading={savingId === product.id}
                      onClick={() => void saveProduct(product.id)}
                    >
                      Save product SEO
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}