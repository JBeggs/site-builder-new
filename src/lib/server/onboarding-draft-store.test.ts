import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { mkdtemp, rm } from 'fs/promises';
import path from 'path';
import os from 'os';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import {
  loadOnboardingDraftFromDisk,
  saveOnboardingDraft,
} from './onboarding-draft-store';

describe('onboarding draft store', () => {
  let tmpDir: string;
  let priorDraftPath: string | undefined;

  beforeEach(async () => {
    tmpDir = await mkdtemp(path.join(os.tmpdir(), 'onboarding-draft-'));
    priorDraftPath = process.env.ONBOARDING_DRAFT_PATH;
    process.env.ONBOARDING_DRAFT_PATH = path.join(tmpDir, 'onboarding-draft.json');
    delete process.env.VERCEL;
  });

  afterEach(async () => {
    if (priorDraftPath === undefined) delete process.env.ONBOARDING_DRAFT_PATH;
    else process.env.ONBOARDING_DRAFT_PATH = priorDraftPath;
    await rm(tmpDir, { recursive: true, force: true });
  });

  it('round-trips a slim draft on disk', async () => {
    const state = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      companyName: 'Karoo Honey',
      generatedLogoCandidates: [`data:image/png;base64,${'x'.repeat(50_000)}`],
    };
    const result = await saveOnboardingDraft({
      state,
      messages: [{ id: 'm1', role: 'assistant', content: 'hi', createdAt: Date.now() }],
      screen: 'chat',
    });
    assert.equal(result.persisted.disk, true);
    const loaded = await loadOnboardingDraftFromDisk();
    assert.ok(loaded?.state.companyName === 'Karoo Honey');
    assert.equal(loaded?.state.generatedLogoCandidates, undefined);
    assert.equal(loaded?.state.generatedLogoCandidatesCount, 1);
  });

  it('returns warnings instead of throwing when disk write fails', async () => {
    const badPath = path.join(tmpDir, 'locked', 'onboarding-draft.json');
    process.env.ONBOARDING_DRAFT_PATH = badPath;
    const result = await saveOnboardingDraft({
      state: { ...emptyOnboardingState(), companyName: 'Test' },
      messages: [],
      screen: 'chat',
    });
    assert.equal(result.persisted.disk, false);
    assert.ok(result.warnings.includes('draft_disk_unavailable'));
    assert.ok(result.updatedAt);
  });
});