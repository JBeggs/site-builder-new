import { cookies } from 'next/headers';
import { aiConfigured } from './ai-client';
import {
  AiAllowanceExceededError,
  allowanceExceededBody,
  consumeOneAiEdit,
  getCompanyAiUsage,
  aiUsageStatus,
} from './ai-usage-store';

const ONBOARDING_AI_COOKIE = 'sb_ai_session';

export async function getOrCreateOnboardingAiSession(): Promise<string> {
  const jar = await cookies();
  let id = jar.get(ONBOARDING_AI_COOKIE)?.value;
  if (!id) {
    id = `ob_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    jar.set(ONBOARDING_AI_COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    });
  }
  return id;
}

export async function assertCanUseAiEdit(companyId: string): Promise<void> {
  const usage = await getCompanyAiUsage(companyId);
  const status = aiUsageStatus(usage);
  if (!status.canConsume) {
    throw new AiAllowanceExceededError(status);
  }
}

export async function recordAiEdit(companyId: string): Promise<void> {
  await consumeOneAiEdit(companyId);
}

export async function onboardingAiUsageKey(): Promise<string> {
  const sessionId = await getOrCreateOnboardingAiSession();
  return `session:${sessionId}`;
}

export function isAiAllowanceError(err: unknown): err is AiAllowanceExceededError {
  return err instanceof AiAllowanceExceededError;
}

export function aiAllowanceResponse(err: AiAllowanceExceededError) {
  return Response.json(allowanceExceededBody(err.status), { status: 402 });
}