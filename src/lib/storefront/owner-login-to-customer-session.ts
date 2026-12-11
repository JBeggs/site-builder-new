import type { CustomerSession } from '@/lib/customer-auth/types';
import type { LoginResponse } from '@/lib/types';
import { storefrontLoginCanManageSite } from '@/lib/storefront/storefront-role';
import type { TenantLoginPayload } from '@/lib/storefront/storefront-role';

export function ownerLoginResponseToCustomerSession(response: LoginResponse): CustomerSession {
  if (!response.company?.id || !response.company.slug) {
    throw new Error('Login response missing company');
  }
  const tenant: TenantLoginPayload = {
    access: response.access,
    refresh: response.refresh,
    user: response.user,
    company: {
      id: response.company.id,
      slug: response.company.slug,
      is_owner: response.company.is_owner ?? response.user?.is_owner,
    },
    profile: response.profile ? { role: response.profile.role } : undefined,
  };
  const canManageSite = storefrontLoginCanManageSite(tenant);
  return {
    access: response.access,
    refresh: response.refresh,
    companyId: response.company.id,
    companySlug: response.company.slug,
    profile: {
      email: response.user?.email || '',
      firstName: response.user?.first_name || '',
      lastName: response.user?.last_name || '',
      phone: '',
      isStoreOwner: canManageSite,
      canManageSite,
    },
  };
}