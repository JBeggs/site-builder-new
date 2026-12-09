import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveOwnerApiCredentials } from './owner-api-session';

describe('resolveOwnerApiCredentials', () => {
  it('uses storefront customer session when legacy auth_tokens are empty', () => {
    const creds = resolveOwnerApiCredentials({
      customerTokens: { access: 'cust-jwt', refresh: 'cust-ref' },
      customerSession: {
        access: 'cust-jwt',
        refresh: 'cust-ref',
        companyId: 'company-uuid',
        companySlug: 'demo',
        profile: {
          email: 'admin@test.com',
          firstName: 'A',
          lastName: 'B',
          phone: '',
          isStoreOwner: true,
          canManageSite: true,
        },
      },
      authTokens: null,
      legacyCompanyId: null,
    });
    assert.equal(creds.access, 'cust-jwt');
    assert.equal(creds.companyId, 'company-uuid');
  });

  it('falls back to legacy owner storage when customer session is absent', () => {
    const creds = resolveOwnerApiCredentials({
      customerTokens: null,
      customerSession: null,
      authTokens: { access: 'legacy-jwt', refresh: 'legacy-ref' },
      legacyCompanyId: 'legacy-company',
    });
    assert.equal(creds.access, 'legacy-jwt');
    assert.equal(creds.companyId, 'legacy-company');
  });
});