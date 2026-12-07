import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  commerceFromFeatureConsent,
  featureConsentAccepted,
  integrationsFromFeatureConsent,
  nextFeatureConsentPrompt,
  parseFeatureConsentReply,
} from './feature-consent';
import { emptyOnboardingState } from '@/lib/onboarding/types';

describe('feature consent', () => {
  it('parses yes no skip replies', () => {
    assert.equal(parseFeatureConsentReply('Yes'), true);
    assert.equal(parseFeatureConsentReply('No'), false);
    assert.equal(parseFeatureConsentReply('Skip'), false);
    assert.equal(parseFeatureConsentReply('maybe'), null);
    assert.equal(parseFeatureConsentReply('Ja', 'af'), true);
    assert.equal(parseFeatureConsentReply('Yebo', 'zu'), true);
    assert.equal(parseFeatureConsentReply('Hayi', 'xh'), false);
  });

  it('defaults commerce off without consent', () => {
    const commerce = commerceFromFeatureConsent('grow', {});
    assert.equal(commerce.onlineCheckoutEnabled, false);
    assert.equal(commerce.whatsappEmailEnquiriesEnabled, false);
    assert.equal(commerce.courierGuyRates, false);
  });

  it('enables enquiry cart checkout with consent', () => {
    const commerce = commerceFromFeatureConsent('free', {
      whatsapp_email_enquiries: true,
    });
    assert.equal(commerce.whatsappEmailEnquiriesEnabled, true);
    assert.equal(commerce.onlineCheckoutEnabled, false);
  });

  it('enables checkout only with consent and plan', () => {
    const start = commerceFromFeatureConsent('start', { online_card_checkout: true });
    assert.equal(start.onlineCheckoutEnabled, true);
    const free = commerceFromFeatureConsent('free', { online_card_checkout: true });
    assert.equal(free.onlineCheckoutEnabled, false);
  });

  it('enables newsletter provider on all plans with consent', () => {
    for (const planId of ['free', 'start', 'grow'] as const) {
      const integrations = integrationsFromFeatureConsent(planId, { newsletter_signup: true });
      assert.equal(integrations.newsletterProvider, 'backend', planId);
    }
  });

  it('walks onboarding feature queue', () => {
    const state = emptyOnboardingState();
    assert.ok(nextFeatureConsentPrompt({ ...state, whatYouSell: 'bakery' }));
    const answered = {
      ...state,
      whatYouSell: 'bakery',
      featureConsent: { whatsapp_email_enquiries: true },
    };
    assert.ok(nextFeatureConsentPrompt(answered));
  });

  it('requires consent and plan for storefront acceptance', () => {
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'free',
          featureConsent: { newsletter_signup: true },
        },
        'newsletter_signup'
      ),
      true
    );
    assert.equal(
      featureConsentAccepted(
        {
          billingPlanId: 'grow',
          featureConsent: { newsletter_signup: false },
        },
        'newsletter_signup'
      ),
      false
    );
  });
});