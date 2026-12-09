import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled } from './mock-backend';
import {
  storefrontLoginCanManageSite,
  type TenantLoginPayload,
} from '@/lib/storefront/storefront-role';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export type StoreManagementAccessResult =
  | { status: 'unauthorized' }
  | { status: 'ok'; canManage: boolean; email: string };

export async function resolveStoreManagementAccess(
  accessToken: string
): Promise<StoreManagementAccessResult> {
  const config = await loadSiteConfigFromDisk();

  if (mockApiEnabled()) {
    if (accessToken === 'mock-superuser' || accessToken === 'mock-access') {
      return { status: 'ok', canManage: true, email: 'owner@example.com' };
    }
    if (accessToken.startsWith('mock-customer-')) {
      return { status: 'ok', canManage: false, email: 'shopper@example.com' };
    }
    return { status: 'unauthorized' };
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
  if (config?.companyId) headers['X-Company-Id'] = config.companyId;

  const res = await fetch(`${API_BASE_URL}/auth/user/`, { headers });
  if (res.status === 401 || res.status === 403) {
    return { status: 'unauthorized' };
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Could not load account profile (${res.status})`);
  }

  const body = unwrap<{
    email?: string;
    user?: TenantLoginPayload['user'];
    company?: { id?: string; slug?: string; is_owner?: boolean };
    profile?: { role?: string; phone?: string };
  }>(await res.json());

  const email = (body.user?.email || body.email || '').trim();
  const tenant: TenantLoginPayload = {
    access: accessToken,
    refresh: '',
    user: body.user,
    company: config?.companyId
      ? {
          id: config.companyId,
          slug: config.companySlug,
          is_owner: body.company?.is_owner ?? body.user?.is_owner,
        }
      : body.company?.id
        ? {
            id: body.company.id,
            slug: body.company.slug || '',
            is_owner: body.company.is_owner,
          }
        : undefined,
    profile: body.profile,
  };

  return {
    status: 'ok',
    canManage: storefrontLoginCanManageSite(tenant),
    email,
  };
}