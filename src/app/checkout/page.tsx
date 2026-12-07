'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils';
import type { CheckoutPayload, PaymentMethod } from '@/lib/store/cart-types';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { getCustomerTokens, setCustomerSession } from '@/lib/customer-auth/storage';
import type { CustomerSession } from '@/lib/customer-auth/types';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { cartFetch } from '@/lib/store/cart-client';
import { submitPayfastCheckout } from '@/lib/client/payfast-submit';

type CommercePublic = {
  paymentProviders: PaymentMethod[];
  flatRateShippingZar: number;
  collectionEnabled: boolean;
  courierGuyRates: boolean;
};

export default function CheckoutPage() {
  const { cart, loading } = useCart();
  const { isAuthenticated, profile } = useCustomerAuth();
  const router = useRouter();
  const [commerce, setCommerce] = useState<CommercePublic | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createAccount, setCreateAccount] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');

  const [form, setForm] = useState<CheckoutPayload>({
    customer: { firstName: '', lastName: '', email: '', phone: '' },
    shippingAddress: {
      street: '',
      city: '',
      postalCode: '',
      country: 'ZA',
    },
    deliveryMethod: 'standard',
    paymentMethod: 'cash',
    notes: '',
  });

  useEffect(() => {
    fetch('/api/store/commerce-settings')
      .then((r) => r.json())
      .then((d) => setCommerce(d))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (commerce?.paymentProviders?.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- default from owner settings
      setForm((f) => ({ ...f, paymentMethod: commerce.paymentProviders[0] }));
    }
  }, [commerce]);

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      customer: {
        firstName: profile.firstName || f.customer.firstName,
        lastName: profile.lastName || f.customer.lastName,
        email: profile.email || f.customer.email,
        phone: profile.phone || f.customer.phone,
      },
    }));
  }, [profile]);

  useEffect(() => {
    if (!isAuthenticated || !profile || profile.isStoreOwner) return;
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    void fetch('/api/store/customer/addresses', {
      headers: { Authorization: `Bearer ${tokens.access}` },
    })
      .then((r) => r.json())
      .then((d) => {
        const list = (d.addresses || []) as Array<{
          line1: string;
          line2?: string;
          city: string;
          province?: string;
          postal_code: string;
          country: string;
          is_default: boolean;
        }>;
        const def = list.find((a) => a.is_default) || list[0];
        if (!def) return;
        setForm((f) => ({
          ...f,
          shippingAddress: {
            street: [def.line1, def.line2].filter(Boolean).join(', '),
            city: def.city,
            province: def.province,
            postalCode: def.postal_code,
            country: def.country || 'ZA',
          },
        }));
      })
      .catch(() => undefined);
  }, [isAuthenticated, profile]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload: CheckoutPayload = {
        ...form,
        createAccount: !isAuthenticated && createAccount,
        accountPassword: !isAuthenticated && createAccount ? accountPassword : undefined,
      };
      const res = await cartFetch('/api/store/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');
      if (data.customerSession) {
        setCustomerSession(data.customerSession as CustomerSession);
      }

      if (data.yocoCheckoutUrl) {
        window.location.href = data.yocoCheckoutUrl;
        return;
      }
      if (data.payfastActionUrl && data.payfastFields) {
        submitPayfastCheckout(data.payfastActionUrl, data.payfastFields);
        return;
      }
      if (data.payfastForm) {
        submitPayfastCheckout(
          process.env.NEXT_PUBLIC_PAYFAST_URL || 'https://sandbox.payfast.co.za/eng/process',
          data.payfastForm as Record<string, string>
        );
        return;
      }
      router.push(`/checkout/success?order=${data.order.orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="p-8 text-center text-[var(--muted)]">Loading cart…</p>;

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Checkout</h1>
          <Link href="/shop" className="text-sm text-[var(--accent)]">
            ← Continue shopping
          </Link>
        </div>

        {cart.lines.length === 0 ? (
          <p className="text-[var(--muted)]">Your cart is empty.</p>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-8 md:grid-cols-5">
            <div className="md:col-span-3 space-y-6">
              <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">Contact</h2>
                  {!isAuthenticated && (
                    <Link
                      href={BUILTIN_STOREFRONT_AUTH.checkoutLogin}
                      className="text-sm text-[var(--accent)] underline"
                    >
                      Already have an account? Log in
                    </Link>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="First name"
                    required
                    value={form.customer.firstName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, firstName: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder="Last name"
                    required
                    value={form.customer.lastName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, lastName: e.target.value },
                      }))
                    }
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    required
                    className="sm:col-span-2"
                    value={form.customer.email}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, email: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder="Phone"
                    className="sm:col-span-2"
                    value={form.customer.phone}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, phone: e.target.value },
                      }))
                    }
                  />
                </div>
                {!isAuthenticated && (
                  <div className="space-y-3 border-t border-[var(--border)] pt-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={createAccount}
                        onChange={(e) => setCreateAccount(e.target.checked)}
                      />
                      Create an account for faster checkout next time
                    </label>
                    {createAccount && (
                      <Input
                        type="password"
                        label="Choose a password"
                        autoComplete="new-password"
                        required
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                      />
                    )}
                  </div>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                <h2 className="font-semibold">Delivery</h2>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="delivery"
                    checked={form.deliveryMethod === 'standard'}
                    onChange={() => setForm((f) => ({ ...f, deliveryMethod: 'standard' }))}
                  />
                  Flat-rate shipping
                  {commerce ? ` (R${commerce.flatRateShippingZar.toFixed(2)})` : ''}
                </label>
                {commerce?.collectionEnabled && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="delivery"
                      checked={form.deliveryMethod === 'collect'}
                      onChange={() => setForm((f) => ({ ...f, deliveryMethod: 'collect' }))}
                    />
                    Collection (free)
                  </label>
                )}
                {form.deliveryMethod === 'standard' && (
                  <div className="grid gap-3 pt-2">
                    <Input
                      placeholder="Street address"
                      required
                      value={form.shippingAddress.street}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          shippingAddress: { ...f.shippingAddress, street: e.target.value },
                        }))
                      }
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        placeholder="City"
                        required
                        value={form.shippingAddress.city}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            shippingAddress: { ...f.shippingAddress, city: e.target.value },
                          }))
                        }
                      />
                      <Input
                        placeholder="Postal code"
                        required
                        value={form.shippingAddress.postalCode}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            shippingAddress: {
                              ...f.shippingAddress,
                              postalCode: e.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
                {commerce?.courierGuyRates && (
                  <p className="text-xs text-[var(--muted)]">
                    Courier Guy live rates use the 3pillars backend when public cart is enabled.
                  </p>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                <h2 className="font-semibold">Payment</h2>
                {(commerce?.paymentProviders || ['cash']).map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm capitalize">
                    <input
                      type="radio"
                      name="payment"
                      checked={form.paymentMethod === p}
                      onChange={() => setForm((f) => ({ ...f, paymentMethod: p }))}
                    />
                    {p === 'payfast' ? 'PayFast (redirect)' : p}
                  </label>
                ))}
              </section>
            </div>

            <div className="md:col-span-2 rounded-xl border border-[var(--border)] p-4 h-fit space-y-3">
              <h2 className="font-semibold">Order summary</h2>
              {cart.lines.map((l) => (
                <div key={l.productId} className="flex justify-between text-sm">
                  <span>
                    {l.name} × {l.quantity}
                  </span>
                  <span>{formatCurrency((parseFloat(l.price) * l.quantity).toFixed(2))}</span>
                </div>
              ))}
              <Hr />
              <div className="flex justify-between text-sm">
                <span>Shipping</span>
                <span>
                  {form.deliveryMethod === 'collect'
                    ? 'R0.00'
                    : formatCurrency(cart.shipping)}
                </span>
              </div>
              <Hr />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatCurrency(cart.total)}</span>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Placing order…' : 'Place order'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Hr() {
  return <hr className="border-[var(--border)]" />;
}