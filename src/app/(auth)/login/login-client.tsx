'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { isValidEmail } from '@/lib/auth/validate-email';
import {
  AuthErrorBanner,
  AuthPageLayout,
  AuthPrimaryButton,
  AuthTextLink,
  PasswordField,
} from '@/components/auth/auth-page-layout';

function LoginPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/dashboard';
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError(null);
    setIsLoading(true);

    try {
      await login(email.trim(), password);
      router.push(next.startsWith('/') ? next : '/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        const data = err.data as { code?: string } | undefined;
        if (err.status === 401) {
          setError('Invalid email or password');
        } else if (err.status === 403 && data?.code === 'email_not_verified') {
          setError('Please verify your email before signing in. Check your inbox for the verification link.');
        } else {
          setError(err.message || 'Sign in failed. Please try again.');
        }
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPageLayout
      title="Sign in"
      subtitle="Use your owner account to manage products, orders, and your storefront."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AuthErrorBanner message={error} />}

        <Input
          type="email"
          label="Email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
          onBlur={() => {
            if (email && !isValidEmail(email)) setEmailError('Enter a valid email address');
          }}
          placeholder="you@yourbusiness.co.za"
          required
          autoComplete="email"
          autoFocus
          error={emailError || undefined}
        />

        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          show={showPassword}
          onToggleShow={() => setShowPassword((s) => !s)}
          autoComplete="current-password"
          placeholder="Your password"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <AuthTextLink href="/forgot-password">Forgot password?</AuthTextLink>
        </div>

        <AuthPrimaryButton isLoading={isLoading}>Sign in</AuthPrimaryButton>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--muted)]">
        New here?{' '}
        <AuthTextLink href="/signup">Create an account</AuthTextLink>
      </p>
      <p className="mt-3 text-center text-sm text-[var(--muted)]">
        Shopping on a store?{' '}
        <AuthTextLink href="/account/login">Customer sign in</AuthTextLink>
      </p>
    </AuthPageLayout>
  );
}

export function LoginClient() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-[var(--muted)]">
          Loading…
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}