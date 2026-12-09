import { clearAuthSessionMeta } from '@/lib/auth-session';
import {
  clearCustomerSession,
  getCustomerSession,
  getCustomerTokens,
  setCustomerSession,
} from '@/lib/customer-auth/storage';
import { resolveOwnerApiCredentials } from '@/lib/owner-api-session';
import type { AuthTokens } from '@/lib/types';

const LEGACY_TOKENS_KEY = 'auth_tokens';
const LEGACY_COMPANY_KEY = 'company_id';

export function readLegacyAuthTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(LEGACY_TOKENS_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored) as AuthTokens;
  } catch {
    return null;
  }
}

/** Tokens used for refresh (storefront customer session preferred over legacy owner keys). */
export function readOwnerRefreshTokens(): AuthTokens | null {
  if (typeof window === 'undefined') return null;
  const customer = getCustomerTokens();
  if (customer?.access && customer.refresh) return customer;
  return readLegacyAuthTokens();
}

export function readOwnerApiCredentials(): { access: string | null; companyId: string | null } {
  if (typeof window === 'undefined') {
    return { access: null, companyId: null };
  }
  return resolveOwnerApiCredentials({
    customerTokens: getCustomerTokens(),
    customerSession: getCustomerSession(),
    authTokens: readLegacyAuthTokens(),
    legacyCompanyId: localStorage.getItem(LEGACY_COMPANY_KEY),
  });
}

/**
 * Persist refreshed tokens so both storefront customer storage and legacy owner readers stay in sync.
 */
export function persistOwnerAuthTokens(tokens: AuthTokens): void {
  if (typeof window === 'undefined') return;
  const hadCustomer = Boolean(getCustomerTokens()?.refresh || getCustomerSession());
  const hadLegacy = Boolean(readLegacyAuthTokens());

  if (hadCustomer) {
    const session = getCustomerSession();
    if (session) {
      setCustomerSession({
        ...session,
        access: tokens.access,
        refresh: tokens.refresh,
      });
    } else {
      localStorage.setItem(
        'store_customer_tokens',
        JSON.stringify({ access: tokens.access, refresh: tokens.refresh })
      );
    }
  }

  if (hadLegacy || hadCustomer) {
    localStorage.setItem(LEGACY_TOKENS_KEY, JSON.stringify(tokens));
  }
}

export function clearOwnerAuthSession(): void {
  if (typeof window === 'undefined') return;
  clearCustomerSession();
  localStorage.removeItem(LEGACY_TOKENS_KEY);
  localStorage.removeItem(LEGACY_COMPANY_KEY);
  clearAuthSessionMeta();
}