/**
 * Playwright check: no horizontal scroll at 390px (dark) on storefront + news routes.
 * MOCK_API=true PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/check-viewport-overflow.mjs
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const MOBILE = { width: 390, height: 844 };
const cfgPath = path.join(process.cwd(), 'site-config.json');
const backup = readFileSync(cfgPath, 'utf8');

const commerceConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-4000-8000-000000000101',
  companySlug: 'demo-bakery',
  billingPlanId: 'grow',
  layout: 'modern',
  siteMode: 'commerce',
  brandColor: '#6366f1',
  secondaryColor: '#312e81',
  logoUrl: '',
  name: 'Sunrise Bakery',
  description: 'Artisan bread.',
  contact: { email: 'hello@test.co' },
  productRefs: [{ id: '00000000-0000-4000-8000-000000000201', slug: 'sourdough-loaf' }],
  featureConsent: {},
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
  secondaryColor: '#1E3A8A',
  logoUrl: '',
  name: 'Riverside Herald Demo',
  description: 'Local news.',
  contact: { email: 'news@test.co' },
  productRefs: [],
  featureConsent: {},
  news: {
    coverageAreas: 'Riverside Valley',
    sections: [{ slug: 'local', name: 'Local', color: '#B91C1C' }],
    editors: [{ slug: 'desk', name: 'News Desk' }],
    breakingHeadline: 'Council approves new community hall hours for youth programmes',
  },
};

async function assertNoOverflow(page, route) {
  const bad = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  if (bad) throw new Error(`horizontal overflow: ${route}`);
}

async function visit(page, cfg, path, waitFor) {
  writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);
  await page.setViewportSize(MOBILE);
  await page.goto(`${BASE}${path}?v=${Date.now()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    localStorage.setItem('sitebuilder-theme', 'dark');
    document.documentElement.classList.add('dark');
    localStorage.removeItem('sitebuilder_onboarding_progress_v1');
    localStorage.setItem('storefront_cookie_ack', '1');
  });
  await page.reload({ waitUntil: 'networkidle' });
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 15000 });
  await assertNoOverflow(page, path);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await visit(page, commerceConfig, '/', 'text=Sunrise Bakery');
  await visit(page, commerceConfig, '/shop/sourdough-loaf', 'text=/sourdough|Sunrise/i');
  await visit(page, newsConfig, '/', 'text=Riverside Herald Demo');
  await visit(page, newsConfig, '/articles/community-hall-hours', 'text=/Council|community hall/i');
  console.log('ok: no horizontal overflow at 390px dark');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}