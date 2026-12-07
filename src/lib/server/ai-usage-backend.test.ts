import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import {
  mapUsageRow,
  backendConsumeAiEdit,
  backendGetAiUsage,
  backendRefundAiEdit,
  type OwnerAiAuth,
} from './ai-usage-backend';
import { AiAllowanceExceededError } from './ai-usage-types';

const auth: OwnerAiAuth = {
  accessToken: 'token',
  companyId: 'cmp-1',
};

describe('mapUsageRow', () => {
  it('maps snake_case backend fields', () => {
    const row = mapUsageRow('cmp-1', {
      ai_plan_id: 'grow',
      ai_period_key: '2026-12',
      ai_monthly_used: 5,
      ai_credit_balance: 20,
    });
    assert.equal(row.planId, 'grow');
    assert.equal(row.monthlyUsed, 5);
    assert.equal(row.creditBalance, 20);
  });
});

describe('backend AI usage HTTP client', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('GET ai-usage unwraps data', async () => {
    mock.method(global, 'fetch', async () =>
      Response.json({
        success: true,
        data: {
          ai_plan_id: 'free',
          ai_period_key: '2026-12',
          ai_monthly_used: 1,
          ai_credit_balance: 0,
        },
      })
    );
    const usage = await backendGetAiUsage(auth);
    assert.equal(usage.planId, 'free');
    assert.equal(usage.monthlyUsed, 1);
  });

  it('consume returns consumption_id', async () => {
    mock.method(global, 'fetch', async () =>
      Response.json({
        success: true,
        data: {
          consumption_id: 'cons-1',
          ai_plan_id: 'free',
          ai_period_key: '2026-12',
          ai_monthly_used: 2,
          ai_credit_balance: 0,
        },
      })
    );
    const result = await backendConsumeAiEdit(auth, { source: 'owner_assistant' });
    assert.equal(result.consumptionId, 'cons-1');
    assert.equal(result.usage.monthlyUsed, 2);
  });

  it('consume 402 throws AiAllowanceExceededError', async () => {
    mock.method(global, 'fetch', async () =>
      Response.json(
        {
          success: false,
          error: { code: 'AI_ALLOWANCE_EXCEEDED', message: 'limit' },
          data: {
            ai_plan_id: 'free',
            ai_period_key: '2026-12',
            ai_monthly_used: 10,
            ai_credit_balance: 0,
          },
        },
        { status: 402 }
      )
    );
    await assert.rejects(
      () => backendConsumeAiEdit(auth, { source: 'owner_apply' }),
      (err: unknown) => err instanceof AiAllowanceExceededError
    );
  });

  it('refund POSTs consumption_id', async () => {
    const calls: unknown[] = [];
    mock.method(global, 'fetch', async (_url: unknown, init?: RequestInit) => {
      calls.push(JSON.parse(String(init?.body)));
      return Response.json({ success: true, data: {} });
    });
    await backendRefundAiEdit(auth, 'cons-99');
    assert.deepEqual(calls[0], { consumption_id: 'cons-99' });
  });
});