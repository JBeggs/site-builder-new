'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { auth } from '@/lib/api';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';
import { clearOnboardingClientStorage } from '@/lib/onboarding/onboarding-reset';
import { uiString } from '@/lib/i18n/onboarding-ui';

type Phase = 'none' | 'pending' | 'complete' | 'loading' | 'not_launched';

export function SiteResetControl({ chatLanguage = 'en' }: { chatLanguage?: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [removeProducts, setRemoveProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const headers = useCallback(() => {
    const tokens = auth.getTokens();
    const companyId = localStorage.getItem('company_id');
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
    if (companyId) h['X-Company-Id'] = companyId;
    return h;
  }, []);

  const refreshStatus = useCallback(async () => {
    const res = await fetch('/api/onboarding/reset-status', { headers: headers() });
    const data = (await res.json()) as {
      phase?: Phase;
      message?: string;
      redirectTo?: string;
    };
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
  }, [chatLanguage, headers, router]);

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
    try {
      const res = await fetch('/api/onboarding/reset-request', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ removeProducts }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setPhase('pending');
      setMessage(data.message || uiString(chatLanguage, 'resetPendingMessage'));
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed');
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
      {phase === 'pending' || phase === 'complete' ? (
        <p className="mt-3 font-medium text-amber-950 dark:text-amber-100">
          {message || uiString(chatLanguage, 'resetPendingMessage')}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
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