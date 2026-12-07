'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartLine, StoreCart } from '@/lib/store/cart-types';

type CartContextValue = {
  cart: StoreCart;
  loading: boolean;
  refresh: () => Promise<void>;
  addLine: (line: Omit<CartLine, 'quantity'> & { quantity?: number }) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeLine: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);

const emptyCart: StoreCart = {
  lines: [],
  subtotal: '0.00',
  shipping: '0.00',
  total: '0.00',
  currency: 'ZAR',
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<StoreCart>(emptyCart);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/store/cart');
      const data = await res.json();
      if (res.ok) setCart(data.cart);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load cart on mount
    void refresh();
  }, [refresh]);

  const persist = useCallback(
    async (lines: CartLine[]) => {
      const res = await fetch('/api/store/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cart update failed');
      setCart(data.cart);
    },
    []
  );

  const addLine = useCallback(
    async (line: Omit<CartLine, 'quantity'> & { quantity?: number }) => {
      const qty = line.quantity ?? 1;
      const existing = cart.lines.find((l) => l.productId === line.productId);
      const lines = existing
        ? cart.lines.map((l) =>
            l.productId === line.productId
              ? { ...l, quantity: l.quantity + qty }
              : l
          )
        : [...cart.lines, { ...line, quantity: qty }];
      await persist(lines);
    },
    [cart.lines, persist]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      const lines =
        quantity <= 0
          ? cart.lines.filter((l) => l.productId !== productId)
          : cart.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l));
      await persist(lines);
    },
    [cart.lines, persist]
  );

  const removeLine = useCallback(
    async (productId: string) => {
      await persist(cart.lines.filter((l) => l.productId !== productId));
    },
    [cart.lines, persist]
  );

  const clear = useCallback(async () => {
    await fetch('/api/store/cart', { method: 'DELETE' });
    setCart(emptyCart);
  }, []);

  const itemCount = useMemo(
    () => cart.lines.reduce((n, l) => n + l.quantity, 0),
    [cart.lines]
  );

  const value = useMemo(
    () => ({
      cart,
      loading,
      refresh,
      addLine,
      updateQuantity,
      removeLine,
      clear,
      itemCount,
    }),
    [cart, loading, refresh, addLine, updateQuantity, removeLine, clear, itemCount]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}