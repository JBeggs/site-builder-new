/**
 * Dark-mode before/after captures for design pass.
 * LABEL=before MOCK_API=true PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-dark-mode-pass.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const LABEL = process.env.LABEL || 'after';
mkdirSync(OUT, { recursive: true });

const cfgPath = path.join(process.cwd(), 'site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

const commerceConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000101',
  companySlug: 'demo-bakery',
  layout: 'modern',
  siteMode: 'commerce',
  brandColor: '#6366f1',
  name: 'Sunrise Bakery',
  tagline: 'Fresh every morning',
  description: 'Artisan bread daily.',
  contact: { email: 'hello@test.co', phone: '0825550101' },
  productRefs: [{ id: '1', slug: 'sourdough-loaf' }],
  featureConsent: { storefront_cookie_notice: true },
};

const newsConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000901',
  companySlug: 'riverside-demo',
  billingPlanId: 'news',
  layout: 'modern',
  siteMode: 'news',
  brandColor: '#B91C1C',
  name: 'Riverside Herald Demo',
  tagline: 'Trusted local journalism',
  description: 'Local news.',
  contact: { email: 'news@test.co', phone: '0825550000' },
  productRefs: [],
  featureConsent: { storefront_cookie_notice: true },
  news: {
    coverageAreas: 'Riverside Valley',
    sections: [
      { slug: 'local', name: 'Local', color: '#B91C1C' },
      { slug: 'sport', name: 'Sport', color: '#2563EB' },
    ],
    editors: [{ slug: 'desk', name: 'News Desk' }],
  },
};

const onboardingProgress = {
  version: 1,
  screen: 'chat',
  state: {
    phase: 'what_you_sell',
    products: [],
    chatLanguage: 'en',
    email: 'owner@test.co',
    password: 'secure-pass-12345',
    companyName: 'Valley Voice',
  },
  messages: [
    {
      id: '1',
      role: 'assistant',
      content: 'What type of site are you building?',
      createdAt: 1,
    },
  ],
};

async function forceDark(page) {
  await page.evaluate(() => {
    localStorage.setItem('sitebuilder-theme', 'dark');
    document.documentElement.classList.add('dark');
  });
}

async function snap(page, name, url, { viewport, fullPage = false, openMenu = false } = {}) {
  if (viewport) await page.setViewportSize(viewport);
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await forceDark(page);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  if (openMenu) {
    const menu = page.getByRole('button', { name: /open menu/i });
    if (await menu.count()) {
      await menu.first().click();
      await page.waitForTimeout(300);
    }
  }
  const file = `${OUT}/dark-${LABEL}-${name}.png`;
  await page.screenshot({ path: file, fullPage });
  console.log('saved', path.basename(file));
}

const browser = await chromium.launch();
try {
  writeFileSync(cfgPath, JSON.stringify({ version: 1, configured: false }, null, 2));
  const page = await browser.newPage();
  await page.route('**/api/onboarding/progress', (route) =>
    route.fulfill({ status: 200, json: { configured: false } })
  );
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((p) => {
    localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
  }, onboardingProgress);
  await snap(page, 'onboarding-mobile-390', '/?e2e=1', {
    viewport: { width: 390, height: 844 },
    fullPage: false,
  });

  writeFileSync(cfgPath, `${JSON.stringify(commerceConfig, null, 2)}\n`);
  await snap(page, 'storefront-mobile-390-menu', '/', {
    viewport: { width: 390, height: 844 },
    openMenu: true,
  });

  writeFileSync(cfgPath, `${JSON.stringify(newsConfig, null, 2)}\n`);
  await snap(page, 'news-mobile-390-menu', '/', {
    viewport: { width: 390, height: 844 },
    openMenu: true,
  });
  await snap(page, 'news-desktop-1280', '/', { viewport: { width: 1280, height: 900 }, fullPage: false });

  await page.evaluate(() => {
    localStorage.setItem('auth_tokens', JSON.stringify({ access: 'mock', refresh: 'mock' }));
    localStorage.setItem('company_id', '00000000-0000-4000-8000-000000000101');
  });
  writeFileSync(cfgPath, JSON.stringify(commerceConfig, null, 2));
  await snap(page, 'owner-mobile-390', '/owner', { viewport: { width: 390, height: 844 } });

  await page.close();
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}