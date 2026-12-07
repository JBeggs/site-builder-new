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
import {
  clearCustomerSession,
  getCustomerSession,
  getCustomerTokens,
  setCustomerSession,
} from './storage';
import type { CustomerProfile, CustomerSession } from './types';

type CustomerAuthContextValue = {
  session: CustomerSession | null;
  profile: CustomerProfile | null;
  isAuthenticated: boolean;
  isStoreOwner: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
  }) => Promise<void>;
  logout: () => void;
  refreshSession: () => void;
};

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(() => {
    setSession(getCustomerSession());
  }, []);

  useEffect(() => {
    refreshSession();
    setLoading(false);
  }, [refreshSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/store/customer/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    const next = data as CustomerSession;
    setCustomerSession(next);
    setSession(next);
  }, []);

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone: string;
    }) => {
      const res = await fetch('/api/store/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign up failed');
      const next = data as CustomerSession;
      setCustomerSession(next);
      setSession(next);
    },
    []
  );

  const logout = useCallback(() => {
    clearCustomerSession();
    setSession(null);
    void fetch('/api/store/customer/logout', { method: 'POST' });
  }, []);

  const value = useMemo(
    () => ({
      session,
      profile: session?.profile ?? null,
      isAuthenticated: Boolean(session?.access || getCustomerTokens()?.access),
      isStoreOwner: Boolean(session?.profile.isStoreOwner),
      loading,
      login,
      register,
      logout,
      refreshSession,
    }),
    [loading, login, logout, register, refreshSession, session]
  );

  return (
    <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  }
  return ctx;
}