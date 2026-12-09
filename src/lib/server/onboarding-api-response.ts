import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import { sanitizeOnboardingDebugMessage } from './sanitize-onboarding-debug-message';
import { showDebugErrorsEnabled } from './show-debug-errors';

export type OnboardingDebugInput = {
  httpStatus?: number;
  code: string;
  message?: string;
  step?: string;
};

export function buildOnboardingClientDebugError(
  input: OnboardingDebugInput
): OnboardingClientDebugError | undefined {
  if (!showDebugErrorsEnabled()) return undefined;
  return {
    httpStatus: input.httpStatus,
    code: input.code,
    step: input.step,
    message: sanitizeOnboardingDebugMessage(input.message),
  };
}

/** Attach `showDebugErrors` and optional sanitized `debugError` for onboarding API JSON. */
export function attachOnboardingResponseMeta<T extends Record<string, unknown>>(
  body: T,
  debug?: OnboardingDebugInput
): T & { showDebugErrors: boolean; debugError?: OnboardingClientDebugError } {
  const enabled = showDebugErrorsEnabled();
  const debugError = debug ? buildOnboardingClientDebugError(debug) : undefined;
  return {
    ...body,
    showDebugErrors: enabled,
    ...(debugError ? { debugError } : {}),
  };
}

export function onboardingClientMetaOnly(): { showDebugErrors: boolean } {
  return { showDebugErrors: showDebugErrorsEnabled() };
}