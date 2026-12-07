'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { Suspense } from 'react';
import { OwnerLoginForm } from './owner-login-form';

export function CustomerLoginForm() {
  const { login } = useCustomerAuth();
  const router = useRouter();
  const params = useSearchParams();
  const ownerMode = params.get('owner') === '1';
  const next = params.get('next') || '/account';
  const ownerRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ownerMode) ownerRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ownerMode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push(next.startsWith('/') ? next : '/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Customers and store owners use this page — pick the form that matches you.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <h2 className="text-lg font-semibold">Shopper</h2>
        <p className="text-sm text-[var(--muted)]">
          Track orders and checkout faster.{' '}
          <Link href="/account/signup" className="text-[var(--accent)] underline">
            Create an account
          </Link>
        </p>
        <Input type="email" label="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          type="password"
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Signing in…' : 'Customer sign in'}
        </Button>
      </form>

      <div ref={ownerRef}>
        <Suspense fallback={<p className="text-sm text-[var(--muted)]">Loading owner sign-in…</p>}>
          <OwnerLoginForm />
        </Suspense>
      </div>
    </div>
  );
}