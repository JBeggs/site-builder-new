'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { loginUrlWithReturn } from '@/lib/auth-redirect';

export function OwnerLoginForm({ compact }: { compact?: boolean }) {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push(next.startsWith('/') ? next : '/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.status === 401 ? 'Invalid email or password' : err.message);
      } else {
        setError('Login failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={
        compact
          ? 'space-y-3'
          : 'space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6'
      }
    >
      {!compact && (
        <div>
          <h2 className="text-lg font-semibold">Store owner</h2>
          <p className="text-sm text-[var(--muted)]">
            Manage your site, products, and dashboard.{' '}
            <Link href={loginUrlWithReturn('/dashboard')} className="text-[var(--accent)] underline">
              Full owner login page
            </Link>
          </p>
        </div>
      )}
      <Input type="email" label="Owner email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input
        type="password"
        label="Password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" className="w-full" variant={compact ? 'outline' : 'primary'} disabled={loading}>
        {loading ? 'Signing in…' : 'Owner sign in'}
      </Button>
    </form>
  );
}