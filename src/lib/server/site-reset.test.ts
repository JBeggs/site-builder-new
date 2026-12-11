import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import { writeFile, readFile } from 'fs/promises';
import path from 'path';
import { SITE_RESET_FEE_ZAR, SITE_RESET_PRICING_COPY } from '@/config/site-reset';
import {
  mockApproveSiteReset,
  mockSiteResetTasksForTests,
  requestSiteResetTask,
  isSiteResetPending,
  isSiteResetApproved,
} from './site-reset-tasks';
import { runSiteResetWorkflow } from './run-site-reset-workflow';
import { readSiteResetProgress } from './site-reset-progress';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'site-config.json');
const PREV_GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const PREV_GITHUB_REPO = process.env.GITHUB_REPO;

const sampleConfig = {
  version: 1,
  configured: true,
  companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  companySlug: 'demo-bakery',
  billingPlanId: 'start',
  name: 'Demo Bakery',
  layout: 'modern',
  brandColor: '#112233',
  logoUrl: 'https://example.com/logo.png',
  description: 'Test bakery',
  contact: { email: 'test@example.com' },
  productRefs: [],
};

describe('paid site reset', () => {
  beforeEach(async () => {
    process.env.NEXT_PUBLIC_MOCK_API = 'true';
    process.env.GITHUB_TOKEN = 'mock-token';
    process.env.GITHUB_REPO = 'JBeggs/site-builder-testing';
    mockSiteResetTasksForTests().length = 0;
    await writeFile(CONFIG_PATH, JSON.stringify(sampleConfig, null, 2) + '\n', 'utf8');
  });

  it('pricing copy states R500 once-off', () => {
    assert.equal(SITE_RESET_FEE_ZAR, 500);
    assert.ok(SITE_RESET_PRICING_COPY.includes('500'));
    assert.ok(SITE_RESET_PRICING_COPY.includes('once-off'));
  });

  it('request creates pending task and blocks duplicate pending', async () => {
    const first = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.equal(first.ok, true);
    assert.equal(first.created, true);
    assert.ok(isSiteResetPending(first.task ?? null));

    const second = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: true,
      companySlug: 'demo-bakery',
    });
    assert.equal(second.created, false);
    assert.equal(mockSiteResetTasksForTests().length, 1);
  });

  it('approved task runs workflow once (idempotent claim)', async () => {
    const { task } = await requestSiteResetTask({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      removeProducts: false,
      companySlug: 'demo-bakery',
    });
    assert.ok(task);
    const approvedRow = mockApproveSiteReset('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11');
    assert.ok(approvedRow);
    assert.ok(isSiteResetApproved({ ...approvedRow! }));

    const approved = mockSiteResetTasksForTests().find((t) => t.id === task!.id)!;

    const outcome1 = await runSiteResetWorkflow({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      task: { ...approved },
    });
    assert.equal(outcome1, 'complete');

    const raw = await readFile(CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as { configured: boolean };
    assert.equal(parsed.configured, false, 'mock reset writes local site-config stub for onboarding');

    const after = mockSiteResetTasksForTests().find((t) => t.id === task!.id)!;
    assert.equal(after.metadata.reset_applied, true);

    const outcome2 = await runSiteResetWorkflow({
      accessToken: 'tok',
      companyId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      task: after,
    });
    assert.equal(outcome2, 'complete');
    const raw2 = await readFile(CONFIG_PATH, 'utf8');
    const parsed2 = JSON.parse(raw2) as { configured: boolean };
    assert.equal(parsed2.configured, false);
  });
});