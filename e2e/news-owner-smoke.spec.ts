import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { loginAsOwner } from './helpers/auth';

const fixture = path.join(__dirname, 'fixtures', 'site-config-news.json');
const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(N1) news site owner dashboard loads', async ({ page }) => {
  copyFileSync(fixture, rootConfig);
  await loginAsOwner(page, '/owner');
  await expect(page.getByText(/Demo News Desk|Owner/i).first()).toBeVisible({ timeout: 60_000 });
});
