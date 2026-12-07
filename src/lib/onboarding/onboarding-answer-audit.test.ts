import test from 'node:test';
import assert from 'node:assert/strict';
import { ruleBasedAnswerFixes } from './onboarding-answer-audit';
import type { OnboardingState } from './types';

function baseState(): OnboardingState {
  return {
    phase: 'answer_review',
    chatLanguage: 'en',
    email: 'owner@example.com',
    password: 'longpassword',
    companyName: 'Password saved securely',
    whatYouSell: 'Coffee',
    targetCustomers: 'Locals',
    addressLine: '1 Main St',
    contactEmail: 'not-an-email',
    contactPhone: '123',
    brandColor: '#000000',
    layout: 'minimal',
    productsSkipped: true,
    pageContent: {
      about: { title: 'About', heading: 'About', intro: 'We roast.' },
      contact: { title: 'Contact', heading: 'Contact', intro: 'Hello.' },
      shop: { title: 'Shop', heading: '', intro: '' },
    },
    featureConsent: {
      whatsapp_email_enquiries: true,
      builder_subdomain_branding: false,
      ai_assisted_edits: false,
      online_card_checkout: true,
      custom_domain: false,
      newsletter_signup: true,
      calcom_bookings: false,
      courier_guy_shipping: false,
      storefront_contact_form: false,
    },
  };
}

test('ruleBasedAnswerFixes flags password-like company name and bad email', () => {
  const fixes = ruleBasedAnswerFixes(baseState());
  assert.ok(fixes.some((f) => f.field === 'companyName'));
  assert.ok(fixes.some((f) => f.field === 'contactEmail'));
  assert.ok(fixes.some((f) => f.field === 'contactPhone'));
});

test('ruleBasedAnswerFixes flags missing shop intro and newsletter on free tier', () => {
  const fixes = ruleBasedAnswerFixes(baseState());
  assert.ok(fixes.some((f) => f.field === 'pageContent.shop'));
  assert.ok(fixes.some((f) => f.field === 'featureConsent.newsletter_signup'));
});