'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  fetchOwnerBillingPlan,
  type OwnerBillingPlan,
} from '@/lib/client/billing-plan-client';

const POLL_MS = 2500;

/**
 * After Yoco redirect, poll GET billing/plan until pending_checkout clears (webhook applied).
 */
export function useOwnerBillingReturn(onSettled?: () => void) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [billing, setBilling] = useState<OwnerBillingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const stripReturnQuery = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('billing_return');
    next.delete('checkout_id');
    next.delete('plan');
    next.delete('mock_checkout');
    const qs = next.toString();
    router.replace(qs ? `/owner?${qs}` : '/owner', { scroll: false });
  }, [router, searchParams]);

  useEffect(() => {
    const billingReturn =
      searchParams.get('billing_return') === '1' ||
      searchParams.get('plan') === 'success' ||
      searchParams.get('mock_checkout') === '1';
    const checkoutId = searchParams.get('checkout_id')?.trim() || undefined;

    if (!billingReturn) {
      setPolling(false);
      return () => clearTimer();
    }

    let cancelled = false;

    async function tick() {
      if (cancelled) return;
      setPolling(true);
      setError(null);
      try {
        const snap = await fetchOwnerBillingPlan(checkoutId);
        if (cancelled) return;
        setBilling(snap);
        if (snap.pending_checkout) {
          timerRef.current = setTimeout(() => void tick(), POLL_MS);
          return;
        }
        setPolling(false);
        onSettled?.();
        stripReturnQuery();
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Could not confirm payment');
        setPolling(false);
      }
    }

    void tick();
    return () => {
      cancelled = true;
      clearTimer();
    };
  }, [searchParams, onSettled, stripReturnQuery]);

  return { billing, error, polling };
}