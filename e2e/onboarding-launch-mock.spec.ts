import { test, expect } from '@playwright/test';
import { copyFileSync, readFileSync } from 'fs';
import path from 'path';
import { E2E_COMPANY_ID, E2E_OWNER_EMAIL, E2E_OWNER_PASSWORD, loginAsOwner } from './helpers/auth';

const launched = path.join(__dirname, 'fixtures', 'site-config.json');
const unlaunched = path.join(__dirname, 'fixtures', 'site-config-unlaunched.json');
const rootConfig = path.join(__dirname, '..', 'site-config.json');

test.afterEach(() => {
  copyFileSync(launched, rootConfig);
});

test('(M2a) unlaunched site launches via confirm with mock publish', async ({ page }) => {
  copyFileSync(unlaunched, rootConfig);
  let githubCalls = 0;
  await page.route('https://api.github.com/**', async (route) => {
    githubCalls += 1;
    await route.abort();
  });

  await page.goto('/');
  await expect(page.locator('body')).toContainText(/language|onboarding|set up|Sunrise/i);

  const access = 'mock-access';
  const companyId = E2E_COMPANY_ID;
  const state = {
    phase: 'review',
    companyName: 'Sunrise Bakery',
    contactEmail: 'hello@sunrise.test',
    description: 'Artisan bread daily.',
    layout: 'modern',
    brandColor: '#6366f1',
    billingPlanId: 'grow',
    chatLanguage: 'en',
    products: [],
    layoutConfirmed: true,
    brandColorsConfirmed: true,
    siteMode: 'commerce',
    email: E2E_OWNER_EMAIL,
    password: E2E_OWNER_PASSWORD,
    accessToken: access,
    backendCompanyId: companyId,
    backendCompanySlug: 'demo-bakery',
    optionalExtrasCompleted: true,
    answerReview: { completed: true },
  };

  const res = await page.request.post('/api/onboarding/confirm', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${access}`,
      'X-Company-Id': companyId,
    },
    data: { state, accessToken: access, companyId },
  });
  const body = await res.json();
  expect(res.ok(), `launch failed ${res.status()}: ${JSON.stringify(body).slice(0, 400)}`).toBeTruthy();
  expect(body.success).toBe(true);
  expect(String(body.commitSha || '')).toMatch(/^mock-/);
  expect(githubCalls).toBe(0);

  const cfg = JSON.parse(readFileSync(rootConfig, 'utf8')) as { configured?: boolean; name?: string };
  expect(cfg.configured).toBe(true);
  expect(cfg.name).toBe('Sunrise Bakery');
});

test('(M2b) owner re-publish uses mock commit (no GitHub API)', async ({ page }) => {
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
