import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  paymentPreferenceTaskTitle,
  requestOwnerAdminTask,
} from './admin-task-request';

describe('owner admin task request', () => {
  it('mock news_setup succeeds', async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    const res = await requestOwnerAdminTask({
      accessToken: 't',
      companyId: 'c',
      kind: 'news_setup',
    });
    assert.equal(res.ok, true);
    assert.equal(res.created, true);
    delete process.env.NEXT_PUBLIC_MOCK_API;
  });

  it('payment preference titles', () => {
    assert.ok(paymentPreferenceTaskTitle('both').includes('Yoco'));
    assert.ok(paymentPreferenceTaskTitle('payfast').includes('PayFast'));
  });
});