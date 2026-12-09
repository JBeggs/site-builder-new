import { STOREFRONT_SESSION_REFRESHED } from '@/lib/auth-events';
import type { StorefrontSignInRole } from '@/lib/storefront/storefront-role';
import {
  getStorefrontBearerToken,
  mirrorCustomerSessionToOwnerStorage,
  patchCustomerSessionCanManage,
} from '@/lib/storefront/storefront-session-sync';

/** Resolve manage vs shopper from GET /auth/user/ (via management-access) and update stored profile. */
export async function refreshStorefrontRoleFromApi(): Promise<StorefrontSignInRole> {
  const token = getStorefrontBearerToken();
  if (!token) {
    throw new Error('Sign in required');
  }

  const res = await fetch('/api/store/management-access', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { canManage?: boolean; error?: string };

  if (res.status === 401) {
    throw new Error(data.error || 'Sign in required');
  }
  if (!res.ok) {
    throw new Error(data.error || 'Could not verify store access');
  }

  const canManage = Boolean(data.canManage);
  const session = patchCustomerSessionCanManage(canManage);
  if (canManage && session) {
    mirrorCustomerSessionToOwnerStorage(session);
  }

  window.dispatchEvent(
    new CustomEvent(STOREFRONT_SESSION_REFRESHED, { detail: { canManage } })
  );

  return canManage ? 'manager' : 'shopper';
}