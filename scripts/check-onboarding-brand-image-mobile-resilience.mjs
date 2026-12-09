/**
 * Mobile brand-image poll survives resize + visibility without false failure UI.
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:3001 node scripts/check-onboarding-brand-image-mobile-resilience.mjs
 */
import { chromium, devices } from 'playwright';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
const STORAGE_KEY = 'sitebuilder_onboarding_progress_v1';

const JOB = {
  kind: 'logo',
  agentId: 'agent-mobile-test',
  runId: 'run-mobile-test',
  fileStem: 'shop-abcd',
  modelUsed: 'composer-2.5',
  startedAt: Date.now(),
  usageKey: 'onboarding-test-key',
};

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function seedProgress() {
  return {
    version: 1,
    state: {
      phase: 'logo',
      brandingStep: 'logo_pick',
      chatLanguage: 'en',
      companyName: 'Mobile Shop',
      whatYouSell: 'widgets',
      brandColor: '#4F46E5',
      products: [],
      layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
      brandImageCursorJob: JOB,
      brandImageGenerationStartedAt: JOB.startedAt,
    },
    messages: [
      {
        id: 'a1',
        role: 'assistant',
        content: 'Pick a logo',
        createdAt: Date.now(),
      },
    ],
    screen: 'chat',
  };
}

async function installRoutes(page, { statusPollsBeforeDone = 3 } = {}) {
  let polls = 0;
  await page.route('**/api/ai/usage', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ monthlyUsed: 0, monthlyLimit: 10, creditBalance: 0 }),
    });
  });
  await page.route('**/api/onboarding/generate-images/status', async (route) => {
    polls += 1;
    if (polls <= statusPollsBeforeDone) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          status: 'running',
          state: { ...seedProgress().state, brandImageCursorJob: JOB },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        status: 'done',
        images: [TINY_PNG, TINY_PNG, TINY_PNG],
        state: {
          ...seedProgress().state,
          brandImageCursorJob: undefined,
          generatedLogoCandidates: [TINY_PNG, TINY_PNG, TINY_PNG],
          brandingStep: 'logo_pick',
        },
      }),
    });
  });
  await page.route('**/api/onboarding/generate-images', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          status: 'running',
          state: { ...seedProgress().state, brandImageCursorJob: JOB },
        }),
      });
      return;
    }
    await route.continue();
  });
}

async function runDevice(browser, device, label) {
  const context = await browser.newContext({
    ...device,
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await installRoutes(page);

  await page.addInitScript(
    ({ key, payload }) => {
      localStorage.setItem(key, JSON.stringify(payload));
    },
    { key: STORAGE_KEY, payload: seedProgress() }
  );

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="onboarding-chat-card"]', { timeout: 60_000 });

  await page.setViewportSize({
    width: Math.max(320, device.viewport.width - 40),
    height: device.viewport.height + 80,
  });
  await page.waitForTimeout(300);

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get() {
        return this._vs || 'visible';
      },
    });
    document._vs = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    document._vs = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
  });

  const errorVisible = await page
    .locator('[data-testid="onboarding-brand-image-error"]')
    .isVisible()
    .catch(() => false);
  if (errorVisible) {
    throw new Error(`${label}: error panel appeared during resilient poll`);
  }

  await page.waitForSelector('button:has-text("Regenerate options")', { timeout: 45_000 });
  const stillError = await page.locator('[data-testid="onboarding-brand-image-error"]').count();
  if (stillError > 0) {
    throw new Error(`${label}: error panel after successful generation`);
  }
  console.log(`ok ${label}`);
  await context.close();
}

async function main() {
  const browser = await chromium.launch();
  try {
    await runDevice(browser, devices['Pixel 5'], 'pixel-5');
    await runDevice(browser, devices['iPhone 12'], 'iphone-12');
    console.log('onboarding brand image mobile resilience OK');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});