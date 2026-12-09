import { NextResponse } from 'next/server';
import { attachOnboardingResponseMeta } from './onboarding-api-response';
import { onboardingProgressFailureMessage } from './onboarding-progress-route';
import { httpStatusFromBackendErrorMessage } from './backend-http';
import { PublishAuthError } from './publish-auth';
import { BackendApiError } from './backend-api-error';
import { backendHttpErrorMessage } from './backend-http';

export function ownerRouteFailureStatus(err: unknown, fallback: number): number {
  if (err instanceof PublishAuthError) return err.status;
  if (err instanceof BackendApiError && err.upstream) return err.upstream.httpStatus;
  if (err instanceof BackendApiError) return err.status;
  if (err instanceof Error && err.message.startsWith('Backend returned ')) {
    return httpStatusFromBackendErrorMessage(err.message);
  }
  return fallback;
}

export function ownerRouteFailureMessage(err: unknown, fallback: string): string {
  if (err instanceof BackendApiError && err.upstream) {
    return backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path);
  }
  if (err instanceof BackendApiError && err.userMessage.trim()) {
    return err.userMessage.trim();
  }
  return onboardingProgressFailureMessage(err, fallback);
}

/** JSON error for owner/onboarding-adjacent routes; debug carries the real thrown error when enabled. */
export function ownerRouteErrorResponse(
  err: unknown,
  options: {
    status: number;
    code: string;
    userMessage: string;
    extra?: Record<string, unknown>;
  }
) {
  const status = ownerRouteFailureStatus(err, options.status);
  const error = ownerRouteFailureMessage(err, options.userMessage);
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { error, code: options.code, ...options.extra },
      { httpStatus: status, code: options.code },
      err
    ),
    { status }
  );
}