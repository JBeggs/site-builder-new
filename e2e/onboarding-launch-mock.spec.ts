import { test, expect } from '@playwright/test';
import { copyFileSync } from 'fs';
import path from 'path';
import { E2E_COMPANY_ID, loginAsOwner } from './helpers/auth';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test('(M2) owner re-publish uses mock commit (no GitHub API)', async ({ page }) => {
  copyFileSync(launched, rootConfig);
  let githubCalls = 0;
  await page.route('https://api.github.com/**', async (route) => {
    githubCalls += 1;
    await route.abort();
  });

  await loginAsOwner(page, '/owner');
  const creds = await page.evaluate(() => {
    const raw = localStorage.getItem('auth_tokens');
    return raw ? (JSON.parse(raw) as { access?: string }) : {};
  });
  expect(creds.access).toBeTruthy();

  const state = {
    companyName: 'Sunrise Bakery',
    contactEmail: 'hello@sunrise.test',
    description: 'Artisan bread daily.',
    layout: 'modern',
    brandColor: '#6366f1',
    billingPlanId: 'grow',
    chatLanguage: 'en',
    products: [],
  };

  const res = await page.request.patch('/api/onboarding/confirm', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${creds.access}`,
      'X-Company-Id': E2E_COMPANY_ID,
    },
    data: { state },
  });
  const body = await res.json();
  expect(res.ok(), `re-publish failed ${res.status()}: ${JSON.stringify(body).slice(0, 400)}`).toBeTruthy();
  expect(body.success).toBe(true);
  expect(String(body.commitSha || '')).toMatch(/^mock-/);
  expect(githubCalls).toBe(0);
});
