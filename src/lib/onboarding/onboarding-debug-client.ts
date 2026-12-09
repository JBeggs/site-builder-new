import type { OnboardingApiMeta, OnboardingClientDebugError } from './onboarding-debug-types';

export function debugErrorFromApi(
  showDebugErrors: boolean,
  data: OnboardingApiMeta & { code?: string; error?: string; httpStatus?: number }
): OnboardingClientDebugError | undefined {
  if (!showDebugErrors) return undefined;
  if (data.debugError) return data.debugError;
  if (!data.code && !data.error && data.httpStatus === undefined) return undefined;
  return {
    httpStatus: data.httpStatus,
    code: data.code,
    message: data.error,
  };
}

export function formatOnboardingDebugErrorLine(debug: OnboardingClientDebugError): string {
  const parts: string[] = [];
  if (debug.step?.trim()) parts.push(debug.step.trim());
  if (debug.httpStatus !== undefined && debug.httpStatus > 0) {
    parts.push(`HTTP ${debug.httpStatus}`);
  }
  if (debug.code) parts.push(debug.code);
  if (debug.message?.trim()) parts.push(debug.message.trim());
  return parts.join(' · ');
}

/** Merge API + state debug for brand-image errors (never drop server-provided fields). */
export function mergeBrandImageDebugError(
  showDebug: boolean,
  sources: {
    fromState?: OnboardingClientDebugError;
    debugError?: OnboardingClientDebugError;
    httpStatus?: number;
    code?: string;
    apiError?: string;
  }
): OnboardingClientDebugError | undefined {
  if (!showDebug) return undefined;
  const base =
    sources.fromState ||
    sources.debugError ||
    debugErrorFromApi(true, {
      debugError: sources.debugError,
      httpStatus: sources.httpStatus,
      code: sources.code,
      error: sources.apiError,
    });
  if (!base) return undefined;
  return {
    httpStatus: base.httpStatus ?? sources.httpStatus,
    code: base.code || sources.code,
    step: base.step,
    message: base.message || sources.apiError,
  };
}

export function stripImageGenerationErrorForStorage<T extends { debug?: unknown; details?: unknown; publicCode?: unknown }>(
  err: T | undefined,
  showDebugErrors: boolean
): T | undefined {
  if (!err || showDebugErrors) return err;
  const { debug, details, publicCode, ...rest } = err as T & {
    debug?: unknown;
    details?: unknown;
    publicCode?: unknown;
  };
  void debug;
  void details;
  void publicCode;
  return rest as T;
}