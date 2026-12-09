'use client';

import type { ReactNode } from 'react';
import { CartProvider } from '@/components/cart/cart-provider';
import { CartToastProvider } from '@/components/cart/cart-toast-provider';
import { CustomerAuthProvider } from '@/lib/customer-auth/customer-auth-context';

export function StorefrontProviders({
  children,
  cartEnabled = false,
}: {
  children: ReactNode;
  cartEnabled?: boolean;
}) {
  return (
    <CustomerAuthProvider>
      <CartProvider cartEnabled={cartEnabled}>
        <CartToastProvider>{children}</CartToastProvider>
      </CartProvider>
    </CustomerAuthProvider>
  );
}