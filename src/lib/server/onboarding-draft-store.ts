import { readFile, unlink, writeFile } from 'fs/promises';
import path from 'path';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import {
  sanitizeOnboardingState,
  type OnboardingDraftPayload,
} from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { isGithubRepoConfigured, publishFilesToMainRepo, mockPublishFiles } from './github-single-repo';
import { mockApiEnabled } from './mock-backend';
import { serverPatchCompany } from './backend-server';

const DRAFT_PATH = path.join(process.cwd(), 'onboarding-draft.json');

export async function loadOnboardingDraftFromDisk(): Promise<OnboardingDraftPayload | null> {
  try {
    const raw = await readFile(DRAFT_PATH, 'utf8');
    const json = JSON.parse(raw) as OnboardingDraftPayload;
    if (json.version !== 1) return null;
    return json;
  } catch {
    return null;
  }
}

async function writeOnboardingDraftToDisk(payload: OnboardingDraftPayload): Promise<void> {
  await writeFile(DRAFT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

export async function saveOnboardingDraft(params: {
  state: OnboardingState;
  messages: ChatMessage[];
  screen: 'chat' | 'review' | 'progress';
  accessToken?: string;
  companyId?: string;
  commitToGithub?: boolean;
}): Promise<{ updatedAt: string }> {
  const resolved = resolvePhaseFromAnswers(params.state);
  const sanitized = sanitizeOnboardingState(resolved);
  const payload: OnboardingDraftPayload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    state: sanitized,
    messages: params.messages.slice(-80),
    screen: params.screen,
  };
  await writeOnboardingDraftToDisk(payload);

  if (params.accessToken && params.companyId) {
    await syncCompanyFromOnboardingState(params.accessToken, params.companyId, resolved);
  }

  if (params.commitToGithub && isGithubRepoConfigured()) {
    const files = [
      {
        path: 'onboarding-draft.json',
        content: JSON.stringify(payload, null, 2) + '\n',
      },
    ];
    if (mockApiEnabled()) {
      await mockPublishFiles();
    } else {
      await publishFilesToMainRepo({
        files,
        message: 'chore: save onboarding draft progress',
      });
    }
  }

  return { updatedAt: payload.updatedAt };
}

export async function clearOnboardingDraft(): Promise<void> {
  try {
    await unlink(DRAFT_PATH);
  } catch {
    // file may not exist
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