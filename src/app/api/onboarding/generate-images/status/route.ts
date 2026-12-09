import { NextResponse } from 'next/server';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import { stateForBrandImageStatusRequest } from '@/lib/onboarding/onboarding-brand-image-api-state';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { refundLegacyBrandImageUsage } from '@/lib/server/onboarding-brand-image-usage';
import { imageGenerationFailurePayload } from '@/lib/server/onboarding-generate-images-shared';
import {
  classifyBrandImageStatusError,
  handleBrandImageStatusRequest,
} from '@/lib/server/brand-image-status-handler';
import { brandImageJobLogId } from '@/lib/server/onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';
import { logBrandImageFailure } from '@/lib/server/brand-image-debug';

export const maxDuration = 60;

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site is already configured' }, { status: 403 });
  }

  const body = (await request.json()) as { state?: OnboardingState };
  const state: OnboardingState = {
    ...emptyOnboardingState(),
    ...stateForBrandImageStatusRequest(body.state || emptyOnboardingState()),
  };
  const job = state.brandImageCursorJob;
  const kind = job?.kind ?? 'logo';
  if (!job) {
    logBrandImageFailure('status_handler', {
      kind,
      code: 'brand_image_job_missing',
      httpStatus: 400,
      message: 'No brandImageCursorJob on status request body',
    });
    return NextResponse.json(
      imageGenerationFailurePayload(kind, state, 'image_provider_error', {
        step: 'status_handler',
        httpStatus: 400,
        debugMessage: 'No brand image agent job in progress.',
      }),
      { status: 400 }
    );
  }

  try {
    const payload = await handleBrandImageStatusRequest(state);
    return NextResponse.json(payload);
  } catch (err) {
    await refundLegacyBrandImageUsage(job);
    const classified = classifyBrandImageStatusError(err);
    logBrandImageFailure('status_handler', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      ...brandImageErrorLogFields(classified.code),
      message: classified.message?.slice(0, 300),
    });
    return NextResponse.json(
      imageGenerationFailurePayload(kind, state, classified.code, {
        step: 'status_handler',
        debugMessage: classified.message,
      })
    );
  }
}