import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StorefrontBuiltInFooterAuth } from '@/components/storefront/storefront-built-in-auth';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { freshOnboardingSiteConfig } from '@/lib/storefront/onboarding-site-fixture';
import { parseSiteConfig } from '@/lib/site-config-schema';

describe('built-in storefront template (onboarding publish)', () => {
  it('freshly generated site-config is configured with company slug', () => {
    const config = freshOnboardingSiteConfig();
    parseSiteConfig(config);
    assert.equal(config.configured, true);
    assert.equal(config.companySlug, 'fresh-bakery-demo');
  });

  it('builtin footer auth renders Login link for any configured site', () => {
    freshOnboardingSiteConfig();
    const html = renderToStaticMarkup(React.createElement(StorefrontBuiltInFooterAuth));
    assert.match(html, new RegExp(`href="${BUILTIN_STOREFRONT_AUTH.customerLogin}"`));
    assert.match(html, />Login</);
    assert.match(html, />Owner login</);
    assert.ok(html.includes('/login?next='), 'owner login href');
  });
});