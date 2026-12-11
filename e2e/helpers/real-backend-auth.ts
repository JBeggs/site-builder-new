import type { Page } from '@playwright/test';

export const REAL_BACKEND_COMPANY_ID = '122e452e-10a8-4646-ae18-880935f0ce96';

export function realBackendSuperuserConfigured(): boolean {
  return Boolean(
    process.env.E2E_SUPERUSER_EMAIL?.trim() && process.env.E2E_SUPERUSER_PASSWORD
  );
}

function superuserCredentialsFromEnv(): { email: string; password: string } {
  const email = process.env.E2E_SUPERUSER_EMAIL?.trim();
  const password = process.env.E2E_SUPERUSER_PASSWORD;
  if (!email || !password) {
    throw new Error('E2E_SUPERUSER_EMAIL and E2E_SUPERUSER_PASSWORD are required');
  }
  return { email, password };
}

/** Sign in via the real 3pillars-backed login flow (never hard-coded test passwords). */
export async function loginRealSuperuser(page: Page, next = '/owner') {
  const { email, password } = superuserCredentialsFromEnv();
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /^Sign in$/i }).click();
  await page.waitForURL(`**${next}**`, { timeout: 120_000 });
  await page.evaluate((companyId) => {
    localStorage.setItem('company_id', companyId);
  }, REAL_BACKEND_COMPANY_ID);
}

export async function ownerApiContext(page: Page): Promise<{
  access: string;
  companyId: string;
}> {
  return page.evaluate(() => {
    const tokens = localStorage.getItem('auth_tokens');
    const companyId = localStorage.getItem('company_id') || '';
    const parsed = tokens ? (JSON.parse(tokens) as { access?: string }) : null;
    return { access: parsed?.access ?? '', companyId };
  });
}

export function assertNotGenericApiMessage(message: string | undefined, forbidden: string[]) {
  const text = (message || '').trim();
  if (!text) throw new Error('Expected a non-empty API message');
  for (const bad of forbidden) {
    if (text === bad) {
      throw new Error(`API returned generic message: ${bad}`);
    }
  }
}