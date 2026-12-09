'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { auth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  DEFAULT_ARTICLE_DESC_TEMPLATE,
  DEFAULT_ARTICLE_TITLE_TEMPLATE,
  DEFAULT_PRODUCT_DESC_TEMPLATE,
  DEFAULT_PRODUCT_TITLE_TEMPLATE,
  type CatalogSeoDefaults,
  type OwnerSeoPageId,
  type PageSeoEntry,
} from '@/lib/seo/page-seo';

function authHeaders(): Record<string, string> {
  const tokens = auth.getTokens();
  const companyId = localStorage.getItem('company_id');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
  if (companyId) h['X-Company-Id'] = companyId;
  return h;
}

const TAB_LABEL: Record<OwnerSeoPageId, string> = {
  home: 'Home',
  shop: 'Shop',
  about: 'About',
  contact: 'Contact',
  faq: 'FAQ',
  shipping: 'Shipping',
  returns: 'Returns',
  privacy: 'Privacy',
  terms: 'Terms',
  blog: 'Blog / Articles',
  defaults: 'Defaults',
};

function GooglePreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left">
      <p className="truncate text-xs text-[var(--muted)]">{url}</p>
      <p className="mt-0.5 truncate text-base text-[var(--accent)]">{title || 'Page title'}</p>
      <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
        {description || 'Meta description preview'}
      </p>
    </div>
  );
}

export function OwnerSeoPanel() {
  const [enabledPages, setEnabledPages] = useState<OwnerSeoPageId[]>(['home', 'defaults']);
  const [tab, setTab] = useState<OwnerSeoPageId>('home');
  const [pageSeo, setPageSeo] = useState<Record<string, PageSeoEntry>>({});
  const [catalogSeo, setCatalogSeo] = useState<CatalogSeoDefaults>({});
  const [siteImages, setSiteImages] = useState<string[]>([]);
  const [businessName, setBusinessName] = useState('');
  const [perProductFieldsSupported, setPerProductFieldsSupported] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);

  const load = useCallback(() => {
    fetch('/api/owner/seo', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setEnabledPages(d.enabledPages || ['home', 'defaults']);
        setPageSeo(d.pageSeo || {});
        setCatalogSeo(d.catalogSeo || {});
        setSiteImages(d.siteImages || []);
        setBusinessName(d.businessName || '');
        setPerProductFieldsSupported(Boolean(d.perProductFieldsSupported));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Load failed'));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (enabledPages.length && !enabledPages.includes(tab)) {
      setTab(enabledPages[0]);
    }
  }, [enabledPages, tab]);

  const current = pageSeo[tab] || {};
  const titleLen = (current.title || '').length;
  const descLen = (current.metaDescription || '').length;
  const previewUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://yoursite.example/';
    return `${window.location.origin}/`;
  }, []);

  async function save() {
    setError(null);
    const body =
      tab === 'defaults'
        ? { catalogSeo }
        : { pageSeo: { [tab]: pageSeo[tab] || {} } };
    const res = await fetch('/api/owner/seo', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Save failed');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function aiSuggest() {
    if (tab === 'defaults') return;
    setSuggesting(true);
    setSuggestError(null);
    try {
      const res = await fetch('/api/owner/seo/suggest', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ pageId: tab }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Suggest failed');
      setPageSeo((prev) => ({
        ...prev,
        [tab]: {
          ...prev[tab],
          title: data.title,
          metaDescription: data.metaDescription,
        },
      }));
    } catch (e) {
      setSuggestError(e instanceof Error ? e.message : 'AI suggest failed');
    } finally {
      setSuggesting(false);
    }
  }

  function updateCurrent(patch: Partial<PageSeoEntry>) {
    if (tab === 'defaults') return;
    setPageSeo((prev) => ({ ...prev, [tab]: { ...prev[tab], ...patch } }));
  }

  function onImageFile(file: File | null) {
    if (!file || tab === 'defaults') return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (url.startsWith('data:image')) updateCurrent({ ogImageUrl: url });
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>SEO by page</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-[var(--muted)]">
            Set titles and descriptions for each storefront page. Changes save to your live site
            overlay — no redeploy needed.
          </p>
          {error ? <p className="text-amber-700 dark:text-amber-400">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {enabledPages.map((id) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={tab === id ? 'primary' : 'outline'}
                onClick={() => setTab(id)}
              >
                {TAB_LABEL[id]}
              </Button>
            ))}
          </div>

          {tab === 'defaults' ? (
            <div className="space-y-3">
              <p className="text-[var(--muted)]">
                Product and article pages use these templates automatically.{' '}
                {!perProductFieldsSupported ? (
                  <span>
                    Per-product SEO fields are not on the product API yet — templates only.
                  </span>
                ) : null}
              </p>
              <label className="block">
                Product title template
                <Input
                  className="mt-1"
                  value={catalogSeo.productTitleTemplate || DEFAULT_PRODUCT_TITLE_TEMPLATE}
                  onChange={(e) =>
                    setCatalogSeo((c) => ({ ...c, productTitleTemplate: e.target.value }))
                  }
                />
              </label>
              <label className="block">
                Product description template
                <Input
                  className="mt-1"
                  value={catalogSeo.productDescriptionTemplate || DEFAULT_PRODUCT_DESC_TEMPLATE}
                  onChange={(e) =>
                    setCatalogSeo((c) => ({ ...c, productDescriptionTemplate: e.target.value }))
                  }
                />
              </label>
              <label className="block">
                Article title template
                <Input
                  className="mt-1"
                  value={catalogSeo.articleTitleTemplate || DEFAULT_ARTICLE_TITLE_TEMPLATE}
                  onChange={(e) =>
                    setCatalogSeo((c) => ({ ...c, articleTitleTemplate: e.target.value }))
                  }
                />
              </label>
              <label className="block">
                Article description template
                <Textarea
                  className="mt-1"
                  value={catalogSeo.articleDescriptionTemplate || DEFAULT_ARTICLE_DESC_TEMPLATE}
                  onChange={(e) =>
                    setCatalogSeo((c) => ({ ...c, articleDescriptionTemplate: e.target.value }))
                  }
                />
              </label>
              <p className="text-xs text-[var(--muted)]">
                Placeholders: {'{name}'}, {'{description}'}, {'{title}'}, {'{excerpt}'},{' '}
                {'{business}'} ({businessName || 'your shop'}).
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <MotionRow>
                <label className="block flex-1">
                  SEO title
                  <Input
                    className="mt-1"
                    value={current.title || ''}
                    onChange={(e) => updateCurrent({ title: e.target.value })}
                  />
                  <span className={`text-xs ${titleLen > 60 ? 'text-amber-700' : 'text-[var(--muted)]'}`}>
                    {titleLen} / 60 recommended
                  </span>
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-6 gap-1"
                  disabled={suggesting}
                  onClick={() => void aiSuggest()}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {suggesting ? 'Suggesting…' : 'AI suggest'}
                </Button>
              </MotionRow>
              {suggestError ? (
                <p className="text-sm text-red-600 dark:text-red-400">{suggestError}</p>
              ) : null}
              <label className="block">
                Meta description
                <Textarea
                  className="mt-1"
                  value={current.metaDescription || ''}
                  onChange={(e) => updateCurrent({ metaDescription: e.target.value })}
                />
                <span className={`text-xs ${descLen > 155 ? 'text-amber-700' : 'text-[var(--muted)]'}`}>
                  {descLen} / 155 recommended
                </span>
              </label>
              <label className="block">
                Social share image
                <select
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
                  value={current.ogImageUrl || ''}
                  onChange={(e) => updateCurrent({ ogImageUrl: e.target.value || undefined })}
                >
                  <option value="">Default (hero or logo)</option>
                  {siteImages.map((url) => (
                    <option key={url} value={url}>
                      {url.length > 60 ? `${url.slice(0, 57)}…` : url}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs text-[var(--muted)]">
                Upload image
                <input
                  type="file"
                  accept="image/*"
                  className="mt-1 block w-full text-sm"
                  onChange={(e) => onImageFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={current.noIndex === true}
                  onChange={(e) => updateCurrent({ noIndex: e.target.checked })}
                />
                Hide this page from search engines (noindex)
              </label>
              <GooglePreview
                title={current.title || TAB_LABEL[tab]}
                description={current.metaDescription || ''}
                url={previewUrl}
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void save().catch((e) => setError(String(e)))}>
              {saved ? 'Saved' : 'Save SEO'}
            </Button>
            <Link href="/" className="text-sm text-[var(--accent)] underline">
              View storefront
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MotionRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-start gap-2">{children}</div>;
}