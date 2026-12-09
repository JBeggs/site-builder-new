import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import type { CustomerSession } from '@/lib/customer-auth/types';
import {
  storefrontSignInRole,
  type TenantLoginPayload,
} from '@/lib/storefront/storefront-role';
import { mapTenantLoginToCustomerSession } from './customer-store-auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export class StorefrontSignInError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'StorefrontSignInError';
    this.status = status;
  }
}

function loginErrorMessage(data: unknown): string {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>;
    if (typeof d.error === 'string' && d.error.trim()) return d.error;
    if (typeof d.detail === 'string' && d.detail.trim()) return d.detail;
    const err = d.error;
    if (err && typeof err === 'object' && 'message' in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) return msg;
    }
  }
  return 'Login failed';
}

async function siteTenant() {
  const config = await loadSiteConfigFromDisk();
  if (!config?.companyId || !config.companySlug) {
    throw new StorefrontSignInError('Site not configured', 500);
  }
  return config;
}

export type StorefrontManagerLoginPayload = TenantLoginPayload & {
  user: NonNullable<TenantLoginPayload['user']>;
  company: NonNullable<TenantLoginPayload['company']>;
};

export type StorefrontSignInResult =
  | { role: 'shopper'; session: CustomerSession }
  | {
      role: 'manager';
      owner: StorefrontManagerLoginPayload;
    };

function mockManagerOwnerPayload(
  data: TenantLoginPayload,
  companyId: string,
  companySlug: string
): StorefrontManagerLoginPayload {
  return {
    access: data.access,
    refresh: data.refresh,
    user: {
      email: data.user?.email || 'owner@example.com',
      first_name: data.user?.first_name,
      last_name: data.user?.last_name,
      is_owner: true,
      is_superuser: data.user?.is_superuser,
    },
    company: {
      id: companyId,
      slug: companySlug,
      is_owner: true,
    },
    profile: { role: 'business_owner', phone: data.profile?.phone },
  };
}

export async function storefrontSignIn(body: {
  email: string;
  password: string;
}): Promise<StorefrontSignInResult> {
  const config = await siteTenant();

  if (mockApiEnabled()) {
    const superuserLogin =
      body.email === 'superuser@sunrise.test' && body.password === 'SuperPass1!';
    if (superuserLogin) {
      const owner = mockManagerOwnerPayload(
        {
          access: 'mock-superuser',
          refresh: 'mock-refresh',
          user: {
            email: body.email,
            is_superuser: true,
            is_owner: true,
          },
        },
        config.companyId,
        config.companySlug
      );
      return { role: 'manager', owner };
    }
    const session = mockBackend.customerLogin({
      ...body,
      companySlug: config.companySlug,
      companyId: config.companyId,
    });
    if (session.profile.isStoreOwner) {
      const owner = mockManagerOwnerPayload(
        {
          access: 'mock-access',
          refresh: 'mock-refresh',
          user: {
            email: session.profile.email,
            first_name: session.profile.firstName,
            last_name: session.profile.lastName,
            is_owner: true,
          },
        },
        config.companyId,
        config.companySlug
      );
      return { role: 'manager', owner };
    }
    return {
      role: 'shopper',
      session: {
        ...session,
        profile: {
          ...session.profile,
          canManageSite: session.profile.isStoreOwner,
        },
      },
    };
  }

  const res = await fetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: body.email,
      password: body.password,
      company_slug: config.companySlug,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as TenantLoginPayload;
  if (!res.ok) {
    throw new StorefrontSignInError(loginErrorMessage(data), res.status);
  }

  const role = storefrontSignInRole(data);
  if (role === 'manager') {
    if (!data.company?.id) {
      throw new StorefrontSignInError('Login response missing company', 502);
    }
    return {
      role: 'manager',
      owner: {
        ...data,
        user: data.user ?? { email: body.email },
        company: data.company,
      },
    };
  }

  return {
    role: 'shopper',
    session: mapTenantLoginToCustomerSession(data, config.companySlug, config.companyId),
  };
}