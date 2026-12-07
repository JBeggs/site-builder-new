'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { OwnerDashboard } from '@/components/owner/owner-dashboard';
import { OwnerAiEditor } from '@/components/owner/owner-ai-editor';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import type { SiteConfig } from '@/lib/site-config';

export function OwnerPageClient({
  config,
  language,
  demoEditor = false,
  mockOwner = false,
}: {
  config: SiteConfig | null;
  language: string;
  demoEditor?: boolean;
  mockOwner?: boolean;
}) {
  const { isAuthenticated, isLoading, login, canManageCompany } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (demoEditor && process.env.NEXT_PUBLIC_MOCK_API === 'true') {
    return (
      <OwnerShell>
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>
        <OwnerAiEditor language={language} demoPreview />
      </OwnerShell>
    );
  }

  if (!config) {
    return (
      <OwnerShell>
        <CardMessage
          title="Site not launched yet"
          body="Finish onboarding on the home page first. Once your site is live, return here to manage it."
          action={
            <Link href="/">
              <Button>Go to setup</Button>
            </Link>
          }
        />
      </OwnerShell>
    );
  }

  if (isLoading && !mockOwner) {
    return (
      <OwnerShell className="text-sm text-[var(--muted)]">Loading…</OwnerShell>
    );
  }

  if (mockOwner && config) {
    return <OwnerDashboard config={config} language={language} />;
  }

  if (!isAuthenticated || !canManageCompany) {
    return (
      <OwnerShell>
        <div className="mb-6 flex justify-end">
          <ThemeToggle />
        </div>
        <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-[var(--foreground)]">Owner sign in</h1>
          <p className="text-sm text-[var(--muted)]">
            Sign in to manage {config.name} and trigger deploys.
          </p>
          <label className="block text-sm text-[var(--foreground)]">
            Email
            <input
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm text-[var(--foreground)]">
            Password
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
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
          <Link href="/" className="block text-center text-sm text-[var(--muted)]">
            ← Back to site
          </Link>
        </div>
      </OwnerShell>
    );
  }

  return <OwnerDashboard config={config} language={language} />;
}

function CardMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-sm">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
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
    <div className={`min-h-screen bg-[var(--background)] px-4 py-12 ${className || ''}`}>
      {children}
    </div>
  );
}