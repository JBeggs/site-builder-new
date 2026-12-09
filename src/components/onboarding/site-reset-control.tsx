'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import { clearOnboardingClientStorage } from '@/lib/onboarding/onboarding-reset';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  isOwnerSessionExpiredError,
  ownerFetch,
  ownerLoginUrlWithNext,
} from '@/lib/owner/owner-fetch';

type Phase = 'none' | 'pending' | 'complete' | 'loading' | 'not_launched';

export function SiteResetControl({ chatLanguage = 'en' }: { chatLanguage?: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [removeProducts, setRemoveProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await ownerFetch('/api/onboarding/reset-status');
      const data = (await res.json()) as {
        phase?: Phase;
        message?: string;
        redirectTo?: string;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) {
          setSessionExpired(true);
          setMessage(data.error || 'Your session expired — sign in again.');
          return;
        }
        throw new Error(
          data.error || `Backend returned ${res.status} for /api/onboarding/reset-status.`
        );
      }
      setSessionExpired(false);
      if (data.phase === 'not_launched') {
        setPhase('not_launched');
        return;
      }
      if (data.phase === 'complete') {
        setPhase('complete');
        setMessage(data.message || null);
        clearOnboardingClientStorage();
        if (data.redirectTo) router.push(data.redirectTo);
        return;
      }
      if (data.phase === 'pending') {
        setPhase('pending');
        setMessage(data.message || uiString(chatLanguage, 'resetPendingMessage'));
        return;
      }
      setPhase(data.phase === 'loading' ? 'none' : (data.phase ?? 'none'));
      setMessage(data.message || null);
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        setMessage('Your session expired — sign in again.');
        return;
      }
      setMessage(e instanceof Error ? e.message : 'Reset status unavailable');
    }
  }, [chatLanguage, router]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const requestReset = async () => {
    const confirmText = uiString(chatLanguage, 'resetConfirmDialog').replace(
      '{fee}',
      String(SITE_RESET_FEE_ZAR)
    );
    if (!window.confirm(confirmText)) return;
    setSubmitting(true);
    setSessionExpired(false);
    try {
      const res = await ownerFetch('/api/onboarding/reset-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ removeProducts }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          setSessionExpired(true);
          throw new Error(data.error || 'Your session expired — sign in again.');
        }
        throw new Error(
          data.error || `Backend returned ${res.status} for /api/onboarding/reset-request.`
        );
      }
      setPhase('pending');
      setMessage(data.message || uiString(chatLanguage, 'resetPendingMessage'));
    } catch (e) {
      if (isOwnerSessionExpiredError(e)) {
        setSessionExpired(true);
        setMessage('Your session expired — sign in again.');
      } else {
        setMessage(e instanceof Error ? e.message : 'Request failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (phase === 'not_launched' || phase === 'loading') {
    return null;
  }

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/30">
      <p className="font-medium text-amber-950 dark:text-amber-100">
        {uiString(chatLanguage, 'resetMySite')}
      </p>
      <p className="mt-1 text-amber-900/90 dark:text-amber-200/90">
        {uiString(chatLanguage, 'resetExplain').replace('{fee}', String(SITE_RESET_FEE_ZAR))}
      </p>
      {sessionExpired ? (
        <p className="mt-3 text-amber-950 dark:text-amber-100">
          Your session expired — sign in again.{' '}
          <Link href={ownerLoginUrlWithNext()} className="font-semibold underline">
            Sign in
          </Link>
        </p>
      ) : phase === 'pending' || phase === 'complete' ? (
        <p className="mt-3 font-medium text-amber-950 dark:text-amber-100">
          {message || uiString(chatLanguage, 'resetPendingMessage')}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {message ? (
            <p className="font-medium text-amber-950 dark:text-amber-100">{message}</p>
          ) : null}
          <label className="flex items-center gap-2 text-amber-950 dark:text-amber-100">
            <input
              type="checkbox"
              checked={removeProducts}
              onChange={(e) => setRemoveProducts(e.target.checked)}
            />
            {uiString(chatLanguage, 'resetRemoveProducts')}
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={() => void requestReset()}
          >
            {uiString(chatLanguage, 'resetMySite')}
          </Button>
        </div>
      )}
    </div>
  );
}