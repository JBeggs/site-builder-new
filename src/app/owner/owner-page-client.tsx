'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { OwnerAiEditor } from '@/components/owner/owner-ai-editor';
import { Button } from '@/components/ui/button';

export function OwnerPageClient({
  language,
  demoEditor = false,
}: {
  language: string;
  demoEditor?: boolean;
}) {
  const { isAuthenticated, isLoading, login, canManageCompany } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<'wizard' | 'ai' | null>('ai');

  if (demoEditor && process.env.NEXT_PUBLIC_MOCK_API === 'true') {
    return (
      <OwnerShell>
        <OwnerAiEditor language={language} demoPreview />
      </OwnerShell>
    );
  }

  if (isLoading) {
    return <OwnerShell className="text-sm text-gray-500">Loading…</OwnerShell>;
  }

  if (!isAuthenticated || !canManageCompany) {
    return (
      <OwnerShell>
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Owner sign in</h1>
          <p className="text-sm text-gray-600">
            Sign in to edit your live site and trigger a new deploy.
          </p>
          <label className="block text-sm">
            Email
            <input
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            Password
            <input
              type="password"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button
            className="w-full"
            onClick={async () => {
              try {
                await login(email, password);
              } catch (err) {
                const e = err as Error & { data?: { code?: string } };
                if (e.data?.code === 'email_not_verified') {
                  setError('Verify your email, then sign in again.');
                } else {
                  setError(e.message);
                }
              }
            }}
          >
            Sign in
          </Button>
          <Link href="/" className="block text-center text-sm text-gray-500">
            ← Back to site
          </Link>
        </div>
      </OwnerShell>
    );
  }

  if (editMode === 'wizard') {
    return <OnboardingApp />;
  }

  return (
    <OwnerShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border bg-white p-6">
          <h1 className="text-xl font-semibold">Owner dashboard</h1>
          <p className="mt-2 text-sm text-gray-600">
            Use the AI editor below for quick updates, or reopen the full setup wizard for a from-scratch pass.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditMode('wizard')}>
              Full setup wizard
            </Button>
            <Link href="/">
              <Button variant="ghost">View live storefront</Button>
            </Link>
          </div>
        </div>
        <OwnerAiEditor language={language} />
      </div>
    </OwnerShell>
  );
}

function OwnerShell({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-h-screen bg-slate-50 px-4 py-12 ${className || ''}`}>{children}</div>
  );
}