import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import path from 'path';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import {
  sanitizeOnboardingMessagesForServer,
  sanitizeOnboardingState,
  type OnboardingDraftPayload,
} from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { isGithubRepoConfigured, publishFilesToMainRepo, mockPublishFiles } from './github-single-repo';
import { mockApiEnabled } from './mock-backend';
import { serverPatchCompany } from './backend-server';
import { upsertFile } from './github';
import {
  onboardingDraftOnServerless,
  resolveLegacySharedOnboardingDraftPath,
  resolveOnboardingDraftPath,
} from './onboarding-draft-path';

const GITHUB_DRAFT_PATH = 'onboarding-draft.json';
const GITHUB_DRAFT_MIN_INTERVAL_MS = 45_000;
let lastGithubDraftWriteAt = 0;

export type SaveOnboardingDraftResult = {
  updatedAt: string;
  persisted: {
    disk: boolean;
    github: boolean;
    company: boolean;
  };
  warnings: string[];
};

function parseRepoSlug(): { owner: string; repo: string } {
  const slug = process.env.GITHUB_REPO || 'JBeggs/site-builder-new';
  const [owner, repo] = slug.split('/');
  if (!owner || !repo) {
    throw new Error('GITHUB_REPO must be owner/repo');
  }
  return { owner, repo };
}

async function readDraftFile(filePath: string): Promise<OnboardingDraftPayload | null> {
  try {
    const raw = await readFile(filePath, 'utf8');
    const json = JSON.parse(raw) as OnboardingDraftPayload;
    if (json.version !== 1) return null;
    return json;
  } catch {
    return null;
  }
}

/** Load draft for this browser session only (never a shared global onboarding-draft.json). */
export async function loadOnboardingDraftFromDisk(
  sessionToken: string
): Promise<OnboardingDraftPayload | null> {
  if (!sessionToken?.trim()) return null;
  return readDraftFile(resolveOnboardingDraftPath(sessionToken));
}

async function writeOnboardingDraftToDisk(
  sessionToken: string,
  payload: OnboardingDraftPayload
): Promise<void> {
  const filePath = resolveOnboardingDraftPath(sessionToken);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

async function maybeWriteDraftToGithub(payload: OnboardingDraftPayload): Promise<boolean> {
  if (!isGithubRepoConfigured()) return false;
  const now = Date.now();
  if (now - lastGithubDraftWriteAt < GITHUB_DRAFT_MIN_INTERVAL_MS) return false;
  try {
    const { owner, repo } = parseRepoSlug();
    const content = JSON.stringify(payload, null, 2) + '\n';
    await upsertFile(
      owner,
      repo,
      GITHUB_DRAFT_PATH,
      content,
      'chore: save onboarding draft progress',
      'main'
    );
    lastGithubDraftWriteAt = now;
    return true;
  } catch (err) {
    console.warn('[onboarding-draft] github save failed', err instanceof Error ? err.message : err);
    return false;
  }
}

export class OnboardingDraftSaveError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OnboardingDraftSaveError';
    this.code = code;
  }
}

export async function saveOnboardingDraft(params: {
  sessionToken: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: 'chat' | 'review' | 'progress';
  accessToken?: string;
  companyId?: string;
  commitToGithub?: boolean;
}): Promise<SaveOnboardingDraftResult> {
  if (!params.sessionToken?.trim()) {
    throw new OnboardingDraftSaveError(
      'draft_session_missing',
      'Onboarding session token is required to save draft progress.'
    );
  }
  const warnings: string[] = [];
  let resolved: OnboardingState;
  try {
    resolved = resolvePhaseFromAnswers(params.state);
  } catch (err) {
    throw new OnboardingDraftSaveError(
      'draft_state_invalid',
      err instanceof Error ? err.message : 'Invalid onboarding state'
    );
  }

  const sanitized = sanitizeOnboardingState(resolved);
  const payload: OnboardingDraftPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    state: sanitized,
    messages: sanitizeOnboardingMessagesForServer(params.messages || []),
    screen: params.screen || 'chat',
  };

  let diskOk = false;
  try {
    await writeOnboardingDraftToDisk(params.sessionToken, payload);
    diskOk = true;
  } catch (err) {
    const code = err instanceof Error ? err.message : String(err);
    console.error('[onboarding-draft] disk write failed', code.slice(0, 300));
    warnings.push('draft_disk_unavailable');
  }

  let companyOk = false;
  if (params.accessToken && params.companyId) {
    try {
      await syncCompanyFromOnboardingState(params.accessToken, params.companyId, resolved);
      companyOk = true;
    } catch (err) {
      console.warn('[onboarding-draft] company sync failed', err instanceof Error ? err.message : err);
      warnings.push('company_sync_failed');
    }
  }

  let githubOk = false;
  if (params.commitToGithub && isGithubRepoConfigured()) {
    const files = [
      {
        path: GITHUB_DRAFT_PATH,
        content: JSON.stringify(payload, null, 2) + '\n',
      },
    ];
    try {
      if (mockApiEnabled()) {
        await mockPublishFiles();
      } else {
        await publishFilesToMainRepo({
          files,
          message: 'chore: save onboarding draft progress',
        });
      }
      githubOk = true;
      lastGithubDraftWriteAt = Date.now();
    } catch (err) {
      console.warn('[onboarding-draft] github publish failed', err instanceof Error ? err.message : err);
      warnings.push('github_publish_failed');
    }
  } else if (onboardingDraftOnServerless() && isGithubRepoConfigured()) {
    githubOk = await maybeWriteDraftToGithub(payload);
    if (!githubOk && !diskOk) {
      warnings.push('draft_github_throttled_or_failed');
    }
  }

  return {
    updatedAt: payload.updatedAt,
    persisted: { disk: diskOk, github: githubOk, company: companyOk },
    warnings,
  };
}

export async function clearOnboardingDraft(sessionToken: string): Promise<void> {
  if (sessionToken?.trim()) {
    try {
      await unlink(resolveOnboardingDraftPath(sessionToken));
    } catch {
      // file may not exist
    }
  }
  try {
    await unlink(resolveLegacySharedOnboardingDraftPath());
  } catch {
    // legacy shared draft (pre per-session) — safe to ignore if missing
  }
}

async function syncCompanyFromOnboardingState(
  accessToken: string,
  companyId: string,
  state: OnboardingState
) {
  const patch: Record<string, unknown> = {};
  if (state.companyName) patch.name = state.companyName;
  if (state.description || state.whatYouSell) patch.description = state.description || state.whatYouSell;
  if (state.contactEmail || state.email) patch.email = state.contactEmail || state.email;
  if (state.contactPhone) patch.phone = state.contactPhone;
  if (state.brandColor) patch.brand_color = state.brandColor;
  if (state.addressLine) {
    patch.address_street = state.addressLine;
    patch.address_country = 'ZA';
  }
  if (Object.keys(patch).length === 0) return;
  await serverPatchCompany(accessToken, companyId, patch);
}

export function companyToOnboardingHints(company: {
  name?: string;
  description?: string;
  email?: string;
  phone?: string;
  brand_color?: string;
  address_street?: string;
}): Partial<OnboardingState> {
  const hints: Partial<OnboardingState> = {};
  if (company.name) hints.companyName = company.name;
  if (company.description) {
    hints.description = company.description;
    hints.whatYouSell = company.description;
  }
  if (company.email) hints.contactEmail = company.email;
  if (company.phone) hints.contactPhone = company.phone;
  if (company.brand_color) hints.brandColor = company.brand_color;
  if (company.address_street) hints.addressLine = company.address_street;
  return hints;
}