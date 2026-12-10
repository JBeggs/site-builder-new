import { test, expect } from '@playwright/test';
import {
  assertNotGenericApiMessage,
  loginRealSuperuser,
  ownerApiContext,
  REAL_BACKEND_COMPANY_ID,
  realBackendSuperuserConfigured,
} from './helpers/real-backend-auth';

/** Evidence line for the test report: status + truncated body, never request headers or tokens. */
function logResult(id: string, status: number, body: unknown) {
  const text = JSON.stringify(body) ?? '';
  const safe = /access|refresh|token|password/i.test(text)
    ? '[body withheld: may contain credentials]'
    : text.slice(0, 400);
  console.log(`REAL_BACKEND_RESULT ${id} status=${status} body=${safe}`);
}

const GENERIC_FAILURE_STRINGS = ['AI suggest failed', 'Something went wrong', 'Request failed'];

test.describe('real backend superuser owner flows', () => {
  test.skip(
    !realBackendSuperuserConfigured(),
    'Requires E2E_SUPERUSER_EMAIL and E2E_SUPERUSER_PASSWORD'
  );

  test('(O1) superuser signs in and reaches owner dashboard', async ({ page }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    expect(ctx.access.length).toBeGreaterThan(10);
    expect(ctx.companyId).toBe(REAL_BACKEND_COMPANY_ID);
    await expect(page.getByText(/E2E Production Tenant|Owner/i).first()).toBeVisible({
      timeout: 60_000,
    });
  });

  test('(O2) start over / new site clears onboarding (DELETE progress)', async ({ page }) => {
    await loginRealSuperuser(page, '/owner');
    await expect(page.getByRole('button', { name: /Start over \/ new site/i })).toBeVisible({
      timeout: 60_000,
    });
    page.once('dialog', (d) => d.accept());
    const delPromise = page.waitForResponse(
      (r) =>
        r.url().includes('/api/onboarding/progress') && r.request().method() === 'DELETE'
    );
    await page.getByRole('button', { name: /Start over \/ new site/i }).click();
    const del = await delPromise;
    expect(del.status()).toBe(200);
    const body = (await del.json()) as { ok?: boolean; debugError?: { message?: string } };
    logResult('O2', del.status(), body);
    expect(body.ok).toBe(true);
    if (body.debugError?.message) {
      expect(body.debugError.message).not.toBe('Could not clear onboarding draft.');
    }
  });

  test('(O3) site reset request and status return real backend payloads', async ({
    page,
    request,
  }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const headers = {
      Authorization: `Bearer ${ctx.access}`,
      'X-Company-Id': ctx.companyId,
      'Content-Type': 'application/json',
    };

    const statusBefore = await request.get('/api/onboarding/reset-status', { headers });
    const statusBody = await statusBefore.json();
    logResult('O3 reset-status(before)', statusBefore.status(), statusBody);
    expect(
      statusBefore.status(),
      `reset-status returned ${statusBefore.status()}: ${JSON.stringify(statusBody).slice(0, 200)}`
    ).toBe(200);
    assertNotGenericApiMessage(
      typeof statusBody.error === 'string' ? statusBody.error : statusBody.message,
      ['Request failed']
    );

    const reqRes = await request.post('/api/onboarding/reset-request', {
      headers,
      data: { removeProducts: false },
    });
    const reqBody = await reqRes.json();
    logResult('O3 reset-request', reqRes.status(), reqBody);
    expect(
      reqRes.status(),
      `reset-request returned ${reqRes.status()}: ${JSON.stringify(reqBody).slice(0, 200)}`
    ).toBe(200);
    if (!reqRes.ok()) {
      assertNotGenericApiMessage(reqBody.error, GENERIC_FAILURE_STRINGS);
      if (reqBody.showDebugErrors && reqBody.debugError?.message) {
        expect(reqBody.debugError.message).not.toBe(reqBody.error);
      }
    } else {
      expect(reqBody.message || reqBody.ok !== false).toBeTruthy();
    }

    const statusAfter = await request.get('/api/onboarding/reset-status', { headers });
    const afterBody = await statusAfter.json();
    logResult('O3 reset-status(after)', statusAfter.status(), afterBody);
    expect(statusAfter.status()).toBeLessThan(500);
    expect(afterBody).toBeTruthy();
  });

  test('(O4) settings save does not trigger deploy', async ({ page }) => {
    await loginRealSuperuser(page, '/owner?tab=settings');
    await expect(page.getByRole('button', { name: /Save settings/i })).toBeVisible({
      timeout: 60_000,
    });
    const publishPosts: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/publish') && r.method() === 'POST') {
        publishPosts.push(r.url());
      }
    });
    const desc = page.getByLabel(/Meta description/i);
    if (await desc.isVisible()) {
      await desc.fill(`E2E meta ${Date.now()}`);
    }
    const saveRes = page.waitForResponse(
      (r) => r.url().includes('/api/owner/settings') && r.request().method() === 'PATCH'
    );
    await page.getByRole('button', { name: /Save settings/i }).click();
    const res = await saveRes;
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { ok?: boolean; error?: string };
    logResult('O4 settings PATCH', res.status(), data);
    expect(data.ok).toBe(true);
    expect(publishPosts).toHaveLength(0);
  });

  test('(O5) editor save succeeds', async ({ page }) => {
    await loginRealSuperuser(page, '/owner?tab=editor');
    await expect(page.getByRole('heading', { name: /AI site editor/i }).first()).toBeVisible({
      timeout: 60_000,
    });
    await page.getByRole('button', { name: 'Brand', exact: true }).click();
    const saveResponse = page.waitForResponse(
      (r) => r.url().includes('/api/owner/editor') && r.request().method() === 'PATCH'
    );
    await page.getByRole('button', { name: 'Save brand' }).click();
    const res = await saveResponse;
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { ok?: boolean; error?: string };
    logResult('O5 editor PATCH', res.status(), data);
    if (data.error) assertNotGenericApiMessage(data.error, GENERIC_FAILURE_STRINGS);
    expect(data.ok).toBe(true);
  });

  test('(O6) SEO suggest returns substantive error or success with debug', async ({
    page,
    request,
  }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const res = await request.post('/api/owner/seo/suggest', {
      headers: {
        Authorization: `Bearer ${ctx.access}`,
        'X-Company-Id': ctx.companyId,
        'Content-Type': 'application/json',
      },
      data: { pageId: 'home' },
    });
    const data = (await res.json()) as {
      error?: string;
      suggestions?: unknown[];
      showDebugErrors?: boolean;
      debugError?: { message?: string };
    };
    logResult('O6 seo/suggest', res.status(), data);
    if (res.ok()) {
      expect(Array.isArray(data.suggestions) || data.suggestions === undefined).toBeTruthy();
    } else {
      assertNotGenericApiMessage(data.error, GENERIC_FAILURE_STRINGS);
      expect(data.error).toMatch(
        /AI provider returned|fetch failed|allowance|auth|Backend returned/i
      );
      if (data.showDebugErrors) {
        expect(data.debugError?.message).toBeTruthy();
        // debugError may equal error when the error already is the real thrown message.
        assertNotGenericApiMessage(data.debugError?.message, GENERIC_FAILURE_STRINGS);
      }
    }
  });

  test('(O7) authenticated API errors expose debugError when enabled', async ({ request, page }) => {
    await loginRealSuperuser(page, '/owner');
    const ctx = await ownerApiContext(page);
    const res = await request.post('/api/owner/seo/suggest', {
      headers: {
        Authorization: `Bearer ${ctx.access}`,
        'X-Company-Id': ctx.companyId,
        'Content-Type': 'application/json',
      },
      data: { pageId: 'home' },
    });
    const data = (await res.json()) as {
      showDebugErrors?: boolean;
      debugError?: { message?: string };
      error?: string;
    };
    logResult('O7 seo/suggest', res.status(), data);
    expect(data.showDebugErrors).toBe(true);
    if (res.status() >= 500 && data.error) {
      expect(data.debugError?.message).toBeTruthy();
    }
  });
});