'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { storefrontManagerReturnPath } from '@/lib/storefront/legacy-builder-proxy';

export function CustomerLoginForm() {
  const { login } = useCustomerAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { role } = await login(email, password);
      const destination =
        role === 'manager'
          ? storefrontManagerReturnPath(next)
          : next && next.startsWith('/')
            ? next
            : '/account';
      router.push(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Shoppers and store owners use the same sign-in. We send you to the right place after you
          sign in.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <p className="text-sm text-[var(--muted)]">
          New here?{' '}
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
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}