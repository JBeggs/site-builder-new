import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { refundLegacyBrandImageUsage } from '@/lib/server/onboarding-brand-image-usage';
import { imageGenerationFailurePayload } from '@/lib/server/onboarding-generate-images-shared';
import {
  classifyBrandImageStatusError,
  handleBrandImageStatusRequest,
} from '@/lib/server/brand-image-status-handler';
import { brandImageJobLogId } from '@/lib/server/onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';

export const maxDuration = 60;

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site is already configured' }, { status: 403 });
  }

  const body = (await request.json()) as { state?: OnboardingState };
  const state = body.state || ({} as OnboardingState);
  const job = state.brandImageCursorJob;
  if (!job) {
    return NextResponse.json({ error: 'No brand image agent job in progress.' }, { status: 400 });
  }

  const kind = job.kind;

  try {
    const payload = await handleBrandImageStatusRequest(state);
    return NextResponse.json(payload);
  } catch (err) {
    await refundLegacyBrandImageUsage(job);
    const classified = classifyBrandImageStatusError(err);
    console.error('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      ...brandImageErrorLogFields(classified.code),
      message: classified.message?.slice(0, 300),
    });
    return NextResponse.json(imageGenerationFailurePayload(kind, state, classified.code));
  }
}