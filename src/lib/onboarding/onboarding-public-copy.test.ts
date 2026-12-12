import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { draftPageHero } from './onboarding-page-content';
import { emptyOnboardingState } from './types';
import {
  formatShopReadyCtaPhrase,
  isDeliveryScopeAreaLabel,
  xhLocative,
} from './onboarding-public-copy';

describe('onboarding public copy', () => {
  it('does not paste About notes into intro', () => {
    const state = {
      ...emptyOnboardingState(),
      companyName: 'Sunrise',
      toneOfVoice: 'Friendly and helpful',
      whatYouSell: 'Bread',
      contextSkipped: {
        target_customers: true,
        usp: true,
        service_area: true,
        hours: true,
        social: true,
        cta: true,
      },
    };
    const hero = draftPageHero(state, 'about', 'Friendly and helpful.');
    assert.ok(hero.intro);
    assert.doesNotMatch(hero.intro, /^Friendly and helpful\./);
  });

  it('avoids Based in / We serve templates for delivery-scope labels', () => {
    const area = 'Nationwide delivery across South Africa';
    assert.equal(isDeliveryScopeAreaLabel(area), true);
    const state = {
      ...emptyOnboardingState(),
      companyName: 'Sunrise',
      whatYouSell: 'Bread',
      serviceArea: area,
      primaryCta: 'Shop now',
      contextSkipped: {
        target_customers: true,
        tone: true,
        usp: true,
        service_area: true,
        hours: true,
        social: true,
      },
    };
    const about = draftPageHero(state, 'about');
    assert.doesNotMatch(about.intro, /Based in Nationwide/);
    const contact = draftPageHero(state, 'contact');
    assert.doesNotMatch(contact.intro, /We serve Nationwide/);
    const shop = draftPageHero(state, 'shop');
    assert.match(shop.intro, /Ready to shop\?/i);
    assert.doesNotMatch(shop.intro, /Ready to Shop now\?/);
    assert.equal(formatShopReadyCtaPhrase('en', 'Shop now'), 'Ready to shop?');
  });

  it('xhLocative prefixes place names for Xhosa footer templates', () => {
    assert.equal(xhLocative('Kapa'), 'eKapa');
    assert.equal(xhLocative('eKapa'), 'eKapa');
    const state = {
      ...emptyOnboardingState(),
      companyName: 'Sunrise',
      chatLanguage: 'xh' as const,
      whatYouSell: 'Bread',
      serviceArea: 'Kapa',
      contextSkipped: {
        target_customers: true,
        tone: true,
        usp: true,
        hours: true,
        social: true,
        cta: true,
      },
    };
    const about = draftPageHero(state, 'about');
    assert.match(about.intro, /eKapa/);
    assert.doesNotMatch(about.intro, /e-Kapa/);
  });
});