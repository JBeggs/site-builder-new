'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { OnboardingApp } from '@/components/onboarding/onboarding-app';
import { Button } from '@/components/ui/button';

export default function OwnerPage() {
  const { isAuthenticated, isLoading, login, canManageCompany } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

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

  if (editMode) {
    return <OnboardingApp />;
  }

  return (
    <OwnerShell>
      <div className="mx-auto max-w-lg space-y-4 rounded-2xl border bg-white p-6">
        <h1 className="text-xl font-semibold">Owner dashboard</h1>
        <p className="text-sm text-gray-600">
          Re-run the setup assistant to change branding, products, and layout, then publish an updated{' '}
          <code className="text-xs">site-config.json</code> to main.
        </p>
        <Button onClick={() => setEditMode(true)}>Edit site &amp; redeploy</Button>
        <Link href="/" className="block text-sm text-gray-500">
          View live storefront
        </Link>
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