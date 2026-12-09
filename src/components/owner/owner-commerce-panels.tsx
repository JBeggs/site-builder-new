'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { auth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ContactLead, StoreOrder } from '@/lib/store/cart-types';
import {
  applyFeatureConsentBulk,
  catalogFeaturesForSiteMode,
  featureConsentPlanAvailable,
  type FeatureConsentId,
  type FeatureConsentMap,
} from '@/lib/commerce/feature-consent';
import type { AiPlanId } from '@/config/ai-allowances';
import {
  PAYFAST_SIGNUP_URL,
  YOCO_SIGNUP_URL,
} from '@/lib/commerce/payment-provider-signup';

function authHeaders(): Record<string, string> {
  const tokens = auth.getTokens();
  const companyId = localStorage.getItem('company_id');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
  if (companyId) h['X-Company-Id'] = companyId;
  return h;
}

export function OwnerOrdersPanel() {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/owner/orders', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setOrders(d.orders || []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orders</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-amber-600">{error}</p>}
        {!orders.length && !error && <p className="text-sm text-[var(--muted)]">No orders yet.</p>}
        {orders.map((o) => (
          <div key={o.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
            <div className="flex justify-between font-medium">
              <span>{o.orderNumber}</span>
              <span>R{o.total}</span>
            </div>
            <p className="text-[var(--muted)]">
              {o.customerName} · {o.paymentMethod} · {o.paymentStatus}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OwnerLeadsPanel() {
  const [leads, setLeads] = useState<ContactLead[]>([]);

  useEffect(() => {
    fetch('/api/owner/leads', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => setLeads(d.leads || []));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads inbox</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!leads.length && <p className="text-sm text-[var(--muted)]">No leads yet.</p>}
        {leads.map((l) => (
          <div key={l.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
            <p className="text-xs text-[var(--muted)]">{new Date(l.createdAt).toLocaleString()}</p>
            <ul className="mt-1 space-y-0.5">
              {Object.entries(l.payload).map(([k, v]) => (
                <li key={k}>
                  <span className="font-medium">{k}:</span> {v}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OwnerSettingsPanel() {
  const [commerce, setCommerce] = useState({
    paymentProviders: ['cash', 'yoco'] as string[],
    flatRateShippingZar: 0,
    collectionEnabled: true,
    courierGuyRates: false,
  });
  const [seo, setSeo] = useState({ siteTitle: '', metaDescription: '', noIndex: false });
  const [analytics, setAnalytics] = useState({
    vercelAnalytics: false,
    googleAnalyticsMeasurementId: '',
  });
  const [integrations, setIntegrations] = useState({
    calcomUrl: '',
    newsletterProvider: 'none',
  });
  const [featureConsent, setFeatureConsent] = useState<FeatureConsentMap>({});
  const [billingPlanId, setBillingPlanId] = useState('free');
  const [siteMode, setSiteMode] = useState<'commerce' | 'news'>('commerce');
  const [saved, setSaved] = useState(false);
  const [pendingPayments, setPendingPayments] = useState<
    Array<{ provider: 'yoco' | 'payfast'; signupUrl: string }>
  >([]);

  const load = useCallback(() => {
    fetch('/api/owner/settings', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.commerce) setCommerce((c) => ({ ...c, ...d.commerce }));
        if (d.seo) setSeo((s) => ({ ...s, ...d.seo }));
        if (d.analytics) setAnalytics((a) => ({ ...a, ...d.analytics }));
        if (d.integrations) setIntegrations((i) => ({ ...i, ...d.integrations }));
        if (d.featureConsent) setFeatureConsent(d.featureConsent);
        if (d.billingPlanId) setBillingPlanId(d.billingPlanId);
        if (d.siteMode === 'news' || d.siteMode === 'commerce') setSiteMode(d.siteMode);
      });
  }, []);

  const planId = billingPlanId as AiPlanId;
  const featureRows = catalogFeaturesForSiteMode(siteMode);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    fetch('/api/owner/overview', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => setPendingPayments(d.pendingPaymentSetup || []))
      .catch(() => setPendingPayments([]));
  }, [saved]);

  async function save() {
    await fetch('/api/owner/settings', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ commerce, seo, analytics, integrations, featureConsent }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const togglePayment = (id: string) => {
    setCommerce((c) => {
      const has = c.paymentProviders.includes(id);
      return {
        ...c,
        paymentProviders: has
          ? c.paymentProviders.filter((p) => p !== id)
          : [...c.paymentProviders, id],
      };
    });
  };

  const toggleFeature = (id: FeatureConsentId, on: boolean) => {
    setFeatureConsent((prev) => ({ ...prev, [id]: on }));
  };

  const selectAllAvailable = () => {
    setFeatureConsent((prev) =>
      applyFeatureConsentBulk(prev, planId, siteMode, 'select_available')
    );
  };

  const clearAllAvailable = () => {
    setFeatureConsent((prev) => applyFeatureConsentBulk(prev, planId, siteMode, 'clear_available'));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Feature choices</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-[var(--muted)]">
            Free storefront pages and enquiry cart are on by default for new sites; optional extras
            from onboarding appear here too. Plan:{' '}
            <span className="font-medium capitalize">{billingPlanId}</span>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={selectAllAvailable}>
              Select all available
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={clearAllAvailable}>
              Clear all
            </Button>
          </div>
          {featureRows.map((f) => {
            const available = featureConsentPlanAvailable(f, planId);
            const inputId = `owner-feature-${f.id}`;
            return (
              <label
                key={f.id}
                htmlFor={inputId}
                className={`flex items-start gap-2 rounded-lg border border-transparent px-1 py-0.5 ${
                  available ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  disabled={!available}
                  checked={available && featureConsent[f.id] === true}
                  onChange={(e) => toggleFeature(f.id, e.target.checked)}
                />
                <span>
                  <span className="font-medium text-[var(--foreground)]">{f.label}</span>
                  <span className="block text-xs text-[var(--muted)]">From {f.minPlan} plan</span>
                  {!available ? (
                    <span className="block text-xs text-amber-700 dark:text-amber-400">
                      Upgrade to {f.minPlan} or higher to enable
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Commerce & payments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-[var(--muted)]">
            Payment API keys live in server env or 3pillars integration settings — choose which
            methods customers see here.
          </p>
          <p className="rounded-lg border border-[var(--border)] bg-[var(--accent-soft)]/40 px-3 py-2 text-[var(--foreground)]">
            <span className="font-medium">Before payments work:</span> create and verify your own{' '}
            <a
              href={YOCO_SIGNUP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] underline"
            >
              Yoco
            </a>{' '}
            and/or{' '}
            <a
              href={PAYFAST_SIGNUP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] underline"
            >
              PayFast
            </a>{' '}
            merchant account, then add its keys here or ask our team to connect them. Until keys are
            set, customers use WhatsApp or email checkout.
          </p>
          {pendingPayments.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50">
              {pendingPayments.map((row) => (
                <li key={row.provider}>
                  <a
                    href={row.signupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline underline-offset-2"
                  >
                    Finish setting up {row.provider === 'yoco' ? 'Yoco' : 'PayFast'}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {['cash', 'yoco', 'payfast'].map((p) => (
            <label key={p} className="flex items-center gap-2 capitalize">
              <input
                type="checkbox"
                checked={commerce.paymentProviders.includes(p)}
                onChange={() => togglePayment(p)}
              />
              {p}
            </label>
          ))}
          <label className="block">
            Flat-rate shipping (ZAR)
            <Input
              type="number"
              min={0}
              className="mt-1"
              value={commerce.flatRateShippingZar}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, flatRateShippingZar: Number(e.target.value) }))
              }
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={commerce.collectionEnabled}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, collectionEnabled: e.target.checked }))
              }
            />
            Collection at checkout
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={commerce.courierGuyRates}
              onChange={(e) =>
                setCommerce((c) => ({ ...c, courierGuyRates: e.target.checked }))
              }
            />
            Courier Guy live rates (backend)
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SEO</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            placeholder="Site title (≤70 chars)"
            value={seo.siteTitle}
            onChange={(e) => setSeo((s) => ({ ...s, siteTitle: e.target.value }))}
          />
          <Textarea
            placeholder="Meta description"
            value={seo.metaDescription}
            onChange={(e) => setSeo((s) => ({ ...s, metaDescription: e.target.value }))}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={seo.noIndex}
              onChange={(e) => setSeo((s) => ({ ...s, noIndex: e.target.checked }))}
            />
            Hide from search engines (noindex)
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Integrations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <label className="block">
            Cal.com booking link
            <Input
              className="mt-1"
              placeholder="https://cal.com/your-link"
              value={integrations.calcomUrl}
              onChange={(e) =>
                setIntegrations((i) => ({ ...i, calcomUrl: e.target.value }))
              }
            />
          </label>
          <label className="block">
            Newsletter provider
            <select
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2"
              value={integrations.newsletterProvider}
              onChange={(e) =>
                setIntegrations((i) => ({ ...i, newsletterProvider: e.target.value }))
              }
            >
              <option value="none">Disabled</option>
              <option value="brevo">Brevo (free tier)</option>
              <option value="mailchimp">Mailchimp (free tier)</option>
              <option value="backend">3pillars backend (when available)</option>
            </select>
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <Input
              label="Google Analytics measurement ID"
              placeholder="G-XXXXXXXXXX"
              value={analytics.googleAnalyticsMeasurementId || ''}
              onChange={(e) =>
                setAnalytics((a) => ({
                  ...a,
                  googleAnalyticsMeasurementId: e.target.value.toUpperCase(),
                }))
              }
            />
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs text-[var(--muted)]">
              <li>Go to analytics.google.com and sign in with a Google account.</li>
              <li>Create an account and a property for your business.</li>
              <li>Choose Web, enter your site&apos;s address, and create the stream.</li>
              <li>
                Copy the Measurement ID (starts with G-) and paste it here. Visits start showing in
                Google Analytics within a day.
              </li>
            </ol>
          </div>
          <label className="flex items-center gap-2 text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={analytics.vercelAnalytics}
              onChange={(e) =>
                setAnalytics((a) => ({ ...a, vercelAnalytics: e.target.checked }))
              }
            />
            Vercel Analytics snippet
          </label>
        </CardContent>
      </Card>

      <Button onClick={() => void save()}>{saved ? 'Saved' : 'Save settings'}</Button>
    </div>
  );
}

export function OwnerStatsCard() {
  const [stats, setStats] = useState<{
    orders7d: number;
    leads7d: number;
    gaMeasurementId?: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/owner/stats', { headers: authHeaders() })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Stats unavailable');
        setStats(data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Stats unavailable'));
  }, []);

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Stats (7 days)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!stats) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stats (7 days)</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3 text-sm">
        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">Visits</p>
          {stats.gaMeasurementId ? (
            <a
              href="https://analytics.google.com/"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm font-medium text-[var(--accent)] underline"
            >
              View visits in Google Analytics
            </a>
          ) : (
            <Link
              href="/owner?tab=settings"
              className="mt-1 inline-block text-sm font-medium text-[var(--accent)] underline"
            >
              Add your Google Analytics ID in Settings
            </Link>
          )}
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-[var(--foreground)]">{stats.orders7d}</p>
          <p className="text-[var(--muted)]">Orders</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-semibold text-[var(--foreground)]">{stats.leads7d}</p>
          <p className="text-[var(--muted)]">Leads</p>
        </div>
      </CardContent>
    </Card>
  );
}