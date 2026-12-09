'use client';

import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { auth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AiPlanId } from '@/config/ai-allowances';
import { submitPayfastCheckout } from '@/lib/client/payfast-submit';

type UsageResponse = {
  planId: AiPlanId;
  planLabel: string;
  planPriceZar: number;
  monthlyLimit: number;
  monthlyUsed: number;
  monthlyRemaining: number;
  creditBalance: number;
  totalRemaining: number;
  canConsume: boolean;
  creditPacks: { id: string; credits: number; priceZar: number; label: string }[];
  plans: { id: AiPlanId; label: string; monthlyEdits: number; priceZar: number }[];
};

export function AiUsageWidget() {
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [buying, setBuying] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const headers = useCallback(() => {
    const tokens = auth.getTokens();
    const companyId = localStorage.getItem('company_id');
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
    if (companyId) h['X-Company-Id'] = companyId;
    return h;
  }, []);

  const refresh = useCallback(() => {
    fetch('/api/owner/ai-usage', { headers: headers() })
      .then((r) => r.json())
      .then((d) => {
        if (
          d &&
          typeof d.monthlyLimit === 'number' &&
          Array.isArray(d.creditPacks) &&
          Array.isArray(d.plans)
        ) {
          setUsage(d as UsageResponse);
          return;
        }
        setUsage(null);
      })
      .catch(() => setUsage(null));
  }, [headers]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function buyPack(packId: string, provider: 'yoco' | 'payfast' = 'yoco') {
    setBuying(packId);
    setMessage(null);
    try {
      const res = await fetch('/api/owner/ai-credits/checkout', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ packId, provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Purchase failed');
      if (data.completed) {
        setMessage(data.message || `Added ${data.creditsAdded} credits`);
        refresh();
        return;
      }
      if (data.provider === 'yoco' && data.checkout_url) {
        window.location.href = data.checkout_url;
        return;
      }
      if (data.provider === 'payfast' && data.action_url && data.fields) {
        submitPayfastCheckout(data.action_url, data.fields);
        return;
      }
      setMessage('Checkout started — complete payment in the provider window.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Purchase failed');
    } finally {
      setBuying(null);
    }
  }

  if (!usage) return null;

  const exhausted = !usage.canConsume;

  return (
    <Card
      id="owner-plan-upgrade"
      className={exhausted ? 'border-amber-500/60 bg-amber-500/5' : undefined}
    >
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          AI edits — {usage.planLabel}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid grid-cols-3 gap-2 text-center">
          <UsageStat label="Used this month" value={`${usage.monthlyUsed} / ${usage.monthlyLimit}`} />
          <UsageStat label="Monthly left" value={String(usage.monthlyRemaining)} />
          <UsageStat label="Credits" value={String(usage.creditBalance)} />
        </div>
        {exhausted && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200">
            You have used your monthly AI allowance. Upgrade your plan or buy credit packs to keep
            editing with Gemini.
          </p>
        )}
        <PlanLine plans={usage.plans} current={usage.planId} />
        <div className="flex flex-wrap gap-2">
          {usage.creditPacks.map((pack) => (
            <Button
              key={pack.id}
              size="sm"
              variant="outline"
              disabled={buying === pack.id}
              onClick={() => void buyPack(pack.id, 'yoco')}
              className="gap-1"
            >
              <Zap className="h-3 w-3" />
              {pack.label} — R{pack.priceZar}
            </Button>
          ))}
        </div>
        {message && <p className="text-xs text-[var(--muted)]">{message}</p>}
      </CardContent>
    </Card>
  );
}

function UsageStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-lg font-semibold text-[var(--foreground)]">{value}</p>
      <p className="text-xs text-[var(--muted)]">{label}</p>
    </div>
  );
}

function PlanLine({
  plans,
  current,
}: {
  plans: { id: AiPlanId; label: string; monthlyEdits: number; priceZar: number }[];
  current: AiPlanId;
}) {
  return (
    <p className="text-xs text-[var(--muted)]">
      Plans:{' '}
      {plans
        .map((p) =>
          p.id === current
            ? `${p.label} (current)`
            : `${p.label} R${p.priceZar} (${p.monthlyEdits}/mo)`
        )
        .join(' · ')}
    </p>
  );
}