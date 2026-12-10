import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import {
  getSiteResetTask,
  isSiteResetApproved,
  isSiteResetPending,
} from '@/lib/server/site-reset-tasks';
import { executeApprovedSiteReset } from '@/lib/server/execute-site-reset';
import { BackendApiError } from '@/lib/server/backend-api-error';
import { backendHttpErrorMessage, httpStatusFromBackendErrorMessage } from '@/lib/server/backend-http';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { siteResetLookupErrorResponse } from '@/lib/server/onboarding-reset-route-errors';

function ownerAuthRequiredResponse(message?: string) {
  const expired =
    !message ||
    message === 'Authentication required' ||
    message === 'Owner authentication required' ||
    message === 'Session expired';
  return NextResponse.json(
    {
      error: expired ? 'Your session expired — sign in again.' : message,
    },
    { status: 401 }
  );
}

function routeErrorFromThrown(err: unknown): { error: string; status: number } {
  if (err instanceof BackendApiError && err.upstream) {
    return {
      error: backendHttpErrorMessage(err.upstream.httpStatus, err.upstream.path),
      status: err.upstream.httpStatus,
    };
  }
  const message = err instanceof Error ? err.message : 'Reset status unavailable';
  return {
    error: message,
    status: httpStatusFromBackendErrorMessage(message),
  };
}

export async function GET(request: Request) {
  try {
    const configured = Boolean(await loadSiteConfigFromDisk());
    if (!configured) {
      return NextResponse.json({ phase: 'not_launched' });
    }

    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return ownerAuthRequiredResponse('Owner authentication required');
    }

    const lookup = await getSiteResetTask(owner.accessToken, owner.companyId);
    if (!lookup.ok) {
      return siteResetLookupErrorResponse(lookup);
    }
    const task = lookup.task;

    if (!task) {
      return NextResponse.json({ phase: 'none' });
    }

    if (isSiteResetPending(task)) {
      return NextResponse.json({
        phase: 'pending',
        taskId: task.id,
        message:
          "Reset requested — we'll confirm payment and reset your site.",
      });
    }

    if (isSiteResetApproved(task)) {
      const outcome = await executeApprovedSiteReset({
        accessToken: owner.accessToken,
        companyId: owner.companyId,
        task,
      });
      if (outcome === 'executed' || outcome === 'already_done') {
        return NextResponse.json({
          phase: 'complete',
          taskId: task.id,
          message: 'Reset complete — starting fresh setup.',
          redirectTo: '/',
        });
      }
    }

    if (task.metadata.reset_applied || task.status === 'done') {
      return NextResponse.json({
        phase: 'complete',
        taskId: task.id,
        message: 'Reset complete — starting fresh setup.',
        redirectTo: '/',
      });
    }

    return NextResponse.json({
      phase: 'pending',
      taskId: task.id,
      message:
        "Reset requested — we'll confirm payment and reset your site.",
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      if (err.status === 401) {
        return ownerAuthRequiredResponse(err.message);
      }
      return NextResponse.json(
        attachOnboardingResponseMeta(
          { error: err.message },
          { httpStatus: err.status, code: 'reset_status_auth_failed' },
          err
        ),
        { status: err.status }
      );
    }
    const { error, status } = routeErrorFromThrown(err);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error },
        { httpStatus: status, code: 'reset_status_failed' },
        err
      ),
      { status }
    );
  }
}