/**
 * Screenshot onboarding "Making your logo" progress UI.
 * PLAYWRIGHT_BASE_URL=http://localhost:3000 node scripts/capture-brand-image-progress.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = '/opt/cursor/artifacts';
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const cfgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site-config.json');
mkdirSync(OUT, { recursive: true });

const backup = readFileSync(cfgPath, 'utf8');

const progress = {
  version: 1,
  screen: 'chat',
  state: {
    phase: 'brand_colors',
    products: [],
    layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
    companyName: 'Golden Karoo Honey',
    brandingStep: 'logo_intro',
    chatLanguage: 'en',
    email: 'owner@test.co.za',
    brandColor: '#B45309',
    whatYouSell: 'Honey and pantry goods',
    brandImageCursorJob: {
      kind: 'logo',
      agentId: 'bc-demo-agent',
      runId: 'run-demo',
      fileStem: 'golden-karoo-honey-demo',
      modelUsed: 'composer-2.5',
      startedAt: Date.now(),
      usageKey: 'demo-usage',
    },
  },
  messages: [
    {
      id: 'm1',
      role: 'assistant',
      content: 'Want me to generate a few logo options?',
      createdAt: Date.now() - 2000,
    },
  ],
};

writeFileSync(
  cfgPath,
  JSON.stringify(
    {
      ...JSON.parse(backup),
      configured: false,
      name: 'Golden Karoo Honey',
    },
    null,
    2
  )
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route('**/api/onboarding/generate-images/status', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, status: 'running', state: progress.state }),
    });
  });
  await page.goto(`${BASE}/?e2e=1`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((p) => {
    localStorage.setItem('sitebuilder_onboarding_progress_v1', JSON.stringify(p));
    localStorage.removeItem('sitebuilder_onboarding_cleared');
  }, progress);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Making your logo', { timeout: 15000 });
  await page.screenshot({
    path: `${OUT}/onboarding-making-logo-desktop.png`,
    fullPage: false,
  });
  console.log('saved onboarding-making-logo-desktop.png');
} finally {
  writeFileSync(cfgPath, backup);
  await browser.close();
}