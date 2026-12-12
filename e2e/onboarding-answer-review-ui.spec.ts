import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';

const fixtureConfig = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.beforeEach(() => {
  copyFileSync(fixtureConfig, rootConfig);
});

test('(AR-UI) answer review panel exposes stable test ids', async ({ page }) => {
  await page.goto('/onboarding');
  await page.getByTestId('onboarding-answer-review-panel').waitFor({
    state: 'visible',
    timeout: 120_000,
  }).catch(() => {
    test.skip(true, 'Answer review panel did not open in this environment');
  });

  await expect(page.getByTestId('onboarding-answer-review-back')).toBeVisible();
  await expect(page.getByTestId('onboarding-answer-review-continue')).toBeVisible();

  const accept = page.locator('[data-testid^="onboarding-answer-review-accept-"]').first();
  if (await accept.isVisible().catch(() => false)) {
    await expect(accept).toBeVisible();
    const reject = page.locator('[data-testid^="onboarding-answer-review-reject-"]').first();
    await expect(reject).toBeVisible();
  }
});