import { test, expect } from '@playwright/test';

const useReal = process.env.E2E_REAL_BACKEND_VERIFY === '1';

test.describe('real 3pillars backend smoke', () => {
  test.skip(!useReal, 'Set E2E_REAL_BACKEND_VERIFY=1 to run against https://3pillars.pythonanywhere.com/api');

  test('(R1) check-availability proxies to backend', async ({ request }) => {
    const res = await request.post('/api/onboarding/check-availability', {
      data: { kind: 'email', value: 'real-backend-smoke@example.com' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body).toHaveProperty('available');
  });

  test('(R2) onboarding AI session mint uses backend', async ({ request }) => {
    const res = await request.get('/api/ai/usage');
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { available?: boolean };
    expect(body.available).toBe(true);
  });

  test('(R3) bad owner login surfaces backend message', async ({ request }) => {
    const res = await request.post('/api/store/sign-in', {
      data: { email: 'nobody@example.com', password: 'wrong-password-xyz' },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    const body = (await res.json()) as { error?: string; debugError?: { message?: string } };
    expect(body.error).toMatch(/invalid|password|username/i);
    if (body.debugError) {
      expect(body.debugError.message).toBeTruthy();
    }
  });
});