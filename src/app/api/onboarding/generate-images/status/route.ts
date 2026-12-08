import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { refundOnboardingBrandImageEdit } from '@/lib/server/onboarding-ai-usage';
import { AiImageGenerationError } from '@/lib/server/ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import {
  brandImageJobLogId,
  pollOnboardingBrandImageCursorJob,
  stateAfterBrandImages,
} from '@/lib/server/onboarding-brand-image-cursor';
import { imageGenerationFailurePayload } from '@/lib/server/onboarding-generate-images-shared';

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
    const polled = await pollOnboardingBrandImageCursorJob(job);
    if (polled.status === 'running') {
      return NextResponse.json({
        ok: true,
        status: 'running',
        runStatus: polled.runStatus,
        pricingNote: imageGenerationPricingNote(),
        state,
      });
    }

    if (polled.status === 'failed') {
      await refundOnboardingBrandImageEdit(
        job.usageKey,
        job.consumptionId,
        job.backendCommitted
      );
      const code = polled.error.code;
      console.error('[onboarding/generate-images/status]', {
        kind,
        jobId: brandImageJobLogId(job),
        code,
      });
      return NextResponse.json(imageGenerationFailurePayload(kind, state, code));
    }

    console.info('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      images: polled.images.length,
    });

    return NextResponse.json({
      ok: true,
      status: 'done',
      images: polled.images,
      pricingNote: imageGenerationPricingNote(),
      state: stateAfterBrandImages(state, kind, polled.images),
    });
  } catch (err) {
    await refundOnboardingBrandImageEdit(job.usageKey, job.consumptionId, job.backendCommitted);
    const classified =
      err instanceof AiImageGenerationError
        ? err
        : new AiImageGenerationError('image_provider_error', err instanceof Error ? err.message : 'failed');
    console.error('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      code: classified.code,
    });
    return NextResponse.json(imageGenerationFailurePayload(kind, state, classified.code));
  }
}