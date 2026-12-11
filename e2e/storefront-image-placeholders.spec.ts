import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const noImages = path.join(__dirname, 'fixtures', 'site-config-no-images.json');
const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const viewports = [
  { width: 1280, height: 900, name: '1280' },
  { width: 375, height: 800, name: '375' },
  { width: 320, height: 800, name: '320' },
] as const;

test.describe.configure({ mode: 'serial' });

test.beforeAll(() => {
  copyFileSync(noImages, rootConfig);
  execSync(
    'tmux -f /exec-daemon/tmux.portal.conf send-keys -t prod-server-3010:0.0 C-c; sleep 2; tmux -f /exec-daemon/tmux.portal.conf send-keys -t prod-server-3010:0.0 "cd /agent/repos/site-builder-new && E2E_KEEP_SITE_CONFIG=1 bash e2e/start-server.sh" C-m',
    { shell: '/bin/bash', timeout: 15_000 }
  );
});

test.beforeAll(async () => {
  await new Promise((r) => setTimeout(r, 14_000));
});

test.afterAll(() => {
  copyFileSync(launched, rootConfig);
  execSync(
    'tmux -f /exec-daemon/tmux.portal.conf send-keys -t prod-server-3010:0.0 C-c; sleep 2; tmux -f /exec-daemon/tmux.portal.conf send-keys -t prod-server-3010:0.0 "cd /agent/repos/site-builder-new && bash e2e/start-server.sh" C-m',
    { shell: '/bin/bash', timeout: 15_000 }
  );
});

test('(O29) storefront placeholders when no images', async ({ page }) => {
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto('/');
    await expect(page.locator('header').getByRole('img', { name: /Sunrise Bakery logo/i })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole('img', { name: /homepage banner placeholder/i })).toBeVisible();
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    expect(homeOverflow).toBe(false);
    await page.screenshot({
      path: `/opt/cursor/artifacts/storefront-placeholders-home-${vp.name}.png`,
      fullPage: false,
    });

    await page.goto('/shop');
    await expect(page.getByRole('img', { name: /Sourdough Loaf.*placeholder/i }).first()).toBeVisible();
    await page.screenshot({
      path: `/opt/cursor/artifacts/storefront-placeholders-shop-${vp.name}.png`,
      fullPage: false,
    });

    await page.goto('/shop/sourdough-loaf');
    await expect(page.getByRole('img', { name: /Sourdough Loaf.*placeholder/i })).toBeVisible();
    await page.screenshot({
      path: `/opt/cursor/artifacts/storefront-placeholders-product-${vp.name}.png`,
      fullPage: false,
    });

    await page.goto('/demo-news');
    await expect(
      page.getByRole('img', { name: /Schools rugby finals.*article image placeholder/i }).first()
    ).toBeVisible({ timeout: 30_000 });
    await page.screenshot({
      path: `/opt/cursor/artifacts/storefront-placeholders-news-${vp.name}.png`,
      fullPage: false,
    });
  }
});