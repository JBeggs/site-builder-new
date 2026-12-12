import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { dismissStorefrontAnnouncement } from './helpers/storefront';

const fixture = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

const mobileViewports = [
  { width: 375, height: 800, name: '375' },
  { width: 320, height: 800, name: '320' },
] as const;

test.beforeEach(() => {
  copyFileSync(fixture, rootConfig);
});

test.describe('storefront announcement (mobile)', () => {
  test('(M-bar) dismiss control meets tap target and hides promo', async ({ page }) => {
    const base = JSON.parse(readFileSync(fixture, 'utf8')) as Record<string, unknown>;
    writeFileSync(
      rootConfig,
      JSON.stringify(
        { ...base, storefront: { announcementText: 'M-bar E2E promo — tap to dismiss' } },
        null,
        2
      )
    );

    for (const vp of mobileViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      const dismiss = page.getByTestId('storefront-announcement-dismiss');
      await expect(page.getByText('M-bar E2E promo')).toBeVisible();
      await expect(dismiss).toBeVisible();
      const box = await dismiss.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await dismissStorefrontAnnouncement(page);
      await expect(page.getByText('M-bar E2E promo')).toBeHidden();
    }
  });

  test('(M-cookie) inline mobile cookie bar and dismiss', async ({ page }) => {
    for (const vp of mobileViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.evaluate(() => localStorage.removeItem('storefront_cookie_ack'));
      await page.reload();
      const banner = page.getByTestId('storefront-cookie-banner');
      await expect(banner).toBeVisible();
      await expect(banner).toHaveAttribute('data-cookie-placement', 'inline');
      const dismiss = page.getByTestId('storefront-cookie-dismiss');
      await expect(dismiss).toBeVisible();
      await dismiss.click();
      await expect(banner).toBeHidden();
    }
  });
});