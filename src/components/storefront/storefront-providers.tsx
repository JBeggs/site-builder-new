'use client';

import type { ReactNode } from 'react';
import { CartProvider } from '@/components/cart/cart-provider';
import { CustomerAuthProvider } from '@/lib/customer-auth/customer-auth-context';

export function StorefrontProviders({ children }: { children: ReactNode }) {
  return (
    <CustomerAuthProvider>
      <CartProvider>{children}</CartProvider>
    </CustomerAuthProvider>
  );
}