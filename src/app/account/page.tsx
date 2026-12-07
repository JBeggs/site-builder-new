'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { getSavedAddress, setSavedAddress } from '@/lib/customer-auth/storage';
import type { CustomerSavedAddress } from '@/lib/customer-auth/types';
import type { StoreOrder } from '@/lib/store/cart-types';
import { getCustomerTokens } from '@/lib/customer-auth/storage';
import { formatCurrency } from '@/lib/utils';

export default function CustomerAccountPage() {
  const { isAuthenticated, profile, loading, logout } = useCustomerAuth();
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [address, setAddress] = useState<CustomerSavedAddress>({
    street: '',
    city: '',
    postalCode: '',
    country: 'ZA',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile?.email) return;
    const stored = getSavedAddress(profile.email);
    if (stored) setAddress(stored);
  }, [profile?.email]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    void fetch('/api/store/customer/orders', {
      headers: { Authorization: `Bearer ${tokens.access}` },
    })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => undefined);
  }, [isAuthenticated]);

  if (loading) {
    return <p className="text-[var(--muted)]">Loading…</p>;
  }

  if (!isAuthenticated || !profile) {
    return (
      <div className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <p className="text-[var(--muted)]">Sign in to view your profile and orders.</p>
        <div className="flex gap-3">
          <Link href="/account/login">
            <Button type="button">Login</Button>
          </Link>
          <Link href="/account/signup">
            <Button type="button" variant="outline">
              Sign up
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section className="space-y-2">
        <h1 className="text-2xl font-bold">My account</h1>
        <p className="text-sm text-[var(--muted)]">
          {profile.firstName} {profile.lastName} · {profile.email}
        </p>
        <Button variant="ghost" size="sm" onClick={logout}>
          Sign out
        </Button>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <h2 className="text-lg font-semibold">Saved delivery address</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            className="sm:col-span-2"
            label="Street"
            value={address.street}
            onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))}
          />
          <Input
            label="City"
            value={address.city}
            onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
          />
          <Input
            label="Postal code"
            value={address.postalCode}
            onChange={(e) => setAddress((a) => ({ ...a, postalCode: e.target.value }))}
          />
        </div>
        <Button
          type="button"
          onClick={() => {
            setSavedAddress(profile.email, address);
            setSaved(true);
          }}
        >
          Save address
        </Button>
        {saved && <p className="text-sm text-green-600">Address saved on this device.</p>}
      </section>

      <section id="orders" className="space-y-4 rounded-xl border border-[var(--border)] p-6">
        <h2 className="text-lg font-semibold">Order history</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="font-medium">{o.orderNumber}</span>
                <span className="text-[var(--muted)]">{new Date(o.createdAt).toLocaleDateString()}</span>
                <span>{formatCurrency(o.total)}</span>
                <span className="capitalize text-[var(--muted)]">{o.paymentStatus}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}