import { cookies } from 'next/headers';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  AiAllowanceExceededError,
  allowanceExceededBody,
  refundAiEdit,
  reserveAiEdit,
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

export async function onboardingAiUsageKey(): Promise<string> {
  const sessionId = await getOrCreateOnboardingAiSession();
  return `session:${sessionId}`;
}

export function ownerAiAuth(owner: {
  accessToken: string;
  companyId: string;
}): OwnerAiAuth {
  return { accessToken: owner.accessToken, companyId: owner.companyId };
}

/** Reserve one edit before calling Gemini (or local equivalent). */
export async function reserveOwnerAiEdit(
  auth: OwnerAiAuth,
  source: string
): Promise<{ consumptionId: string }> {
  return reserveAiEdit(auth.companyId, auth, source);
}

export async function reserveOnboardingAiEdit(
  sessionKey: string
): Promise<{ consumptionId: string }> {
  return reserveAiEdit(sessionKey, undefined, 'onboarding');
}

export async function refundReservedAiEdit(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string
): Promise<void> {
  await refundAiEdit(companyOrSessionKey, auth, consumptionId);
}

export function isAiAllowanceError(err: unknown): err is AiAllowanceExceededError {
  return err instanceof AiAllowanceExceededError;
}

export function aiAllowanceResponse(err: AiAllowanceExceededError) {
  return Response.json(allowanceExceededBody(err.status), { status: 402 });
}