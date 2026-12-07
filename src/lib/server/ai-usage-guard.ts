import { cookies } from 'next/headers';
import type { OwnerAiAuth } from './ai-usage-backend';
import {
  AiAllowanceExceededError,
  allowanceExceededBody,
  mintOnboardingAiSessionToken,
  refundAiEdit,
  reserveAiEdit,
  usesBackendOnboardingAi,
} from './ai-usage-store';

const ONBOARDING_AI_COOKIE = 'sb_ai_session_token';

export async function getOrCreateOnboardingAiToken(): Promise<string> {
  const jar = await cookies();
  let token = jar.get(ONBOARDING_AI_COOKIE)?.value;
  if (!token) {
    token = await mintOnboardingAiSessionToken();
    jar.set(ONBOARDING_AI_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    });
  }
  return token;
}

export async function onboardingAiUsageKey(): Promise<string> {
  const token = await getOrCreateOnboardingAiToken();
  return usesBackendOnboardingAi() ? `onboarding:${token}` : `session:${token}`;
}

export function ownerAiAuth(owner: {
  accessToken: string;
  companyId: string;
}): OwnerAiAuth {
  return { accessToken: owner.accessToken, companyId: owner.companyId };
}

export async function reserveOwnerAiEdit(
  auth: OwnerAiAuth,
  source: string
): Promise<{ consumptionId: string; backendCommitted?: boolean }> {
  return reserveAiEdit(auth.companyId, auth, source);
}

export async function reserveOnboardingAiEdit(
  _sessionKey: string
): Promise<{ consumptionId: string; backendCommitted?: boolean; onboardingToken?: string }> {
  const token = await getOrCreateOnboardingAiToken();
  const localKey = usesBackendOnboardingAi() ? `onboarding:${token}` : `session:${token}`;
  const result = await reserveAiEdit(localKey, undefined, 'onboarding', token);
  return { ...result, onboardingToken: token };
}

export async function refundReservedAiEdit(
  companyOrSessionKey: string,
  auth: OwnerAiAuth | undefined,
  consumptionId: string,
  backendCommitted?: boolean
): Promise<void> {
  await refundAiEdit(companyOrSessionKey, auth, consumptionId, backendCommitted);
}

export function isAiAllowanceError(err: unknown): err is AiAllowanceExceededError {
  return err instanceof AiAllowanceExceededError;
}

export function aiAllowanceResponse(err: AiAllowanceExceededError) {
  return Response.json(allowanceExceededBody(err.status), { status: 402 });
}