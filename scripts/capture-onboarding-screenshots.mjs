import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const OUT = '/opt/cursor/artifacts';
mkdirSync(OUT, { recursive: true });

const baseState = {
  phase: 'brand_colors',
  chatLanguage: 'en',
  products: [],
  email: 'demo@example.com',
  password: 'demo-password-12',
  companyName: 'Lantern Studio',
  whatYouSell: 'Handmade ceramics',
  targetCustomers: 'Design lovers in Cape Town',
  toneOfVoice: 'Warm and premium',
  uniqueSellingPoints: 'Small-batch glazes',
  contactEmail: 'hello@lantern.co.za',
  contactPhoneSkipped: true,
  addressLine: '12 Main Rd, Cape Town',
  brandColor: '#4F46E5',
  secondaryColor: '#818CF8',
  layout: 'modern',
  headerVariant: 'balanced',
  footerVariant: 'standard',
  contextSkipped: {
    target_customers: true,
    tone: true,
    usp: true,
    service_area: true,
    hours: true,
    cta: true,
  },
  pageContent: {
    about: {
      title: 'About',
      heading: 'About Lantern Studio',
      intro: 'We craft ceramics for everyday rituals.',
    },
    contact: {
      title: 'Contact',
      heading: 'Contact Lantern Studio',
      intro: 'Reach us for orders and studio visits.',
    },
    shop: {
      title: 'Shop',
      heading: 'Shop ceramics',
      intro: 'Browse mugs, bowls, and vases.',
    },
  },
};

const messages = [
  { id: 'a1', role: 'assistant', content: 'Pick brand colours for your storefront.', createdAt: 1 },
  { id: 'u1', role: 'user', content: 'Looks good', createdAt: 2 },
];

function persist(page, state, screen = 'chat') {
  return page.addInitScript(
    ({ state, screen, messages }) => {
      localStorage.setItem(
        'sitebuilder_onboarding_progress_v1',
        JSON.stringify({ version: 1, state, messages, screen })
      );
    },
    { state, screen, messages }
  );
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await persist(page, { ...baseState, phase: 'language', companyName: undefined }, 'chat');
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.screenshot({ path: `${OUT}/onboarding-chat-refreshed.png`, fullPage: true });

await persist(page, { ...baseState, phase: 'brand_colors' });
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/onboarding-color-picker.png`, fullPage: true });

await persist(page, { ...baseState, phase: 'layout', brandingStep: undefined });
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/onboarding-layout-picker.png`, fullPage: true });

await persist(page, baseState, 'review');
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/onboarding-review-panel.png`, fullPage: true });

await browser.close();
console.log('Saved screenshots to', OUT);