import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSiteConfig } from '@/lib/site-config';
import {
  mergeOwnerOverlayIntoSiteConfig,
  SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY,
} from './site-config-owner-overlay';

describe('site config owner overlay', () => {
  it('uses the documented SiteSetting key', () => {
    assert.equal(SITE_BUILDER_OWNER_OVERLAY_SETTING_KEY, 'site_builder_owner_overlay');
  });

  it('merges commerce and feature consent over baked config', () => {
    const base = buildSiteConfig({
      company: {
        id: 'cid',
        slug: 'shop',
        name: 'Shop',
        email: 'a@b.c',
      },
      layout: 'modern',
      brandColor: '#000',
      productRefs: [],
      commerce: { paymentProviders: ['cash'], flatRateShippingZar: 0, collectionEnabled: true },
      featureConsent: { storefront_contact_form: true },
    });
    const merged = mergeOwnerOverlayIntoSiteConfig(base, {
      commerce: { flatRateShippingZar: 99 },
      featureConsent: { newsletter_signup: true },
    });
    assert.equal(merged.commerce?.flatRateShippingZar, 99);
    assert.equal(merged.featureConsent?.newsletter_signup, true);
    assert.equal(merged.featureConsent?.storefront_contact_form, true);
  });
});