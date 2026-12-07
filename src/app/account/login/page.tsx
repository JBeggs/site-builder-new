import { Suspense } from 'react';
import { CustomerLoginForm } from './login-form';

export default function CustomerLoginPage() {
  return (
    <Suspense fallback={<p className="text-[var(--muted)]">Loading…</p>}>
      <CustomerLoginForm />
    </Suspense>
  );
}