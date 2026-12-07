import type { FeatureConsentId } from '@/lib/commerce/feature-consent';
import type { ScriptedChatLang } from './scripted-chat-lang';

type Copy = { title: string; body: string; planNote: string };

const EN: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp & email enquiries',
    body: 'Shoppers tap WhatsApp or email on product pages instead of paying online. Good for Free sites and simple quotes.',
    planNote: 'Included on Free.',
  },
  builder_subdomain_branding: {
    title: 'Builder branding on your subdomain',
    body: 'Your site lives on a subdomain with a small “Powered by 3Pillars” line in the footer.',
    planNote: 'Free plan default subdomain.',
  },
  ai_assisted_edits: {
    title: 'AI-assisted edits',
    body: 'Use AI in your owner dashboard to update copy, colours, and content within your monthly allowance.',
    planNote: 'Available on every plan (limits vary).',
  },
  online_card_checkout: {
    title: 'Online card checkout',
    body: 'Customers pay by card at checkout. Our team configures Yoco and/or PayFast — you never paste secret keys here.',
    planNote: 'Requires Start plan or higher.',
  },
  custom_domain: {
    title: 'Custom domain',
    body: 'Use your own domain (e.g. www.yourbusiness.co.za). We handle DNS with your host after launch.',
    planNote: 'Requires Start plan or higher.',
  },
  newsletter_signup: {
    title: 'Newsletter sign-up',
    body: 'A simple email sign-up form in your storefront footer so visitors can join your mailing list.',
    planNote: 'Requires Grow plan or higher.',
  },
  calcom_bookings: {
    title: 'Cal.com bookings',
    body: 'Show a booking calendar on your contact page (you add your Cal.com link in settings later).',
    planNote: 'Requires Grow plan or higher.',
  },
  courier_guy_shipping: {
    title: 'Courier Guy shipping',
    body: 'Show live Courier Guy shipping quotes during checkout when we enable rates on your account.',
    planNote: 'Requires Grow plan or higher.',
  },
  news_publisher_site: {
    title: 'News publisher site',
    body: 'Publish articles, categories, and search — a full local news experience for readers.',
    planNote: 'News / newspaper plan.',
  },
  storefront_contact_form: {
    title: 'Contact form',
    body: 'A contact form on your storefront so visitors can message you without opening their email app.',
    planNote: 'Included on Free.',
  },
};

export function featureConsentExplanation(
  lang: ScriptedChatLang,
  id: FeatureConsentId
): Copy {
  void lang;
  return EN[id];
}

export const FEATURE_CONSENT_YES = 'Yes';
export const FEATURE_CONSENT_NO = 'No';
export const FEATURE_CONSENT_SKIP = 'Skip';

export function featureConsentPromptForState(
  lang: ScriptedChatLang,
  id: FeatureConsentId
): string {
  const copy = featureConsentExplanation(lang, id);
  return `${copy.title}\n\n${copy.body}\n\n${copy.planNote}\n\nTurn this on? (Yes / No / Skip)`;
}