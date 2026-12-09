import type { AuthTokens } from '@/lib/types';
import type { CustomerSession } from '@/lib/customer-auth/types';

/** Owner catalog API auth: canonical storefront customer session, then legacy owner keys. */
export function resolveOwnerApiCredentials(input: {
  customerTokens: { access: string; refresh: string } | null;
  customerSession: CustomerSession | null;
  authTokens: AuthTokens | null;
  legacyCompanyId: string | null;
}): { access: string | null; companyId: string | null } {
  const tokens =
    input.customerTokens?.access && input.customerTokens.refresh
      ? input.customerTokens
      : input.authTokens;
  const companyId = input.customerSession?.companyId ?? input.legacyCompanyId;
  return {
    access: tokens?.access ?? null,
    companyId: companyId ?? null,
  };
}