import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

  it('storefront customer chrome has no builder footer branding in source', () => {
    const root = path.dirname(fileURLToPath(import.meta.url));
    const paths = [
      '../../components/storefront/storefront-frame.tsx',
      '../../components/storefront/house/house-header.tsx',
      '../../components/storefront/house/house-news-header.tsx',
      '../../components/storefront/house/house-footer.tsx',
      '../../app/(dashboard)/preview/page.tsx',
    ].map((p) => path.join(root, p));
    const combined = paths.map((p) => readFileSync(p, 'utf8')).join('\n');
    assert.ok(!/Powered by/i.test(combined));
    assert.ok(!/3Pillars/i.test(combined));
    assert.ok(!/builder_subdomain_branding/i.test(combined));
  });

  it('published storefront headers use visible manager auth links component', () => {
    const root = path.dirname(fileURLToPath(import.meta.url));
    const headerPaths = [
      '../../components/storefront/house/house-header.tsx',
      '../../components/storefront/house/house-news-header.tsx',
    ].map((p) => path.join(root, p));
    const combined = headerPaths.map((p) => readFileSync(p, 'utf8')).join('\n');
    assert.match(combined, /StorefrontHeaderAuthLinks/);
    assert.match(combined, /StorefrontManagerHeaderLinks|storefront-header-auth-links/);
  });

  it('builtin footer auth renders Login link for any configured site', () => {
    freshOnboardingSiteConfig();
    const html = renderToStaticMarkup(React.createElement(StorefrontBuiltInFooterAuth));
    assert.match(html, new RegExp(`href="${BUILTIN_STOREFRONT_AUTH.customerLogin}"`));
    assert.match(html, />Login</);
    assert.doesNotMatch(html, />Owner login</);
  });
});