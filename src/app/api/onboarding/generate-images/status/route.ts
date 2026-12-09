import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  commitBrandImageGenerationUsage,
  refundLegacyBrandImageUsage,
  stateWithCommittedBrandImageUsage,
} from '@/lib/server/onboarding-brand-image-usage';
import { AiImageGenerationError } from '@/lib/server/ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import {
  brandImageJobLogId,
  pollOnboardingBrandImageCursorJob,
  stateAfterBrandImages,
} from '@/lib/server/onboarding-brand-image-cursor';
import {
  directImageApiFallbackEnabled,
  generateBrandImagesViaDirectApi,
  imageGenerationFailurePayload,
} from '@/lib/server/onboarding-generate-images-shared';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';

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
      return NextResponse.json(
        attachOnboardingResponseMeta({
          ok: true,
          status: 'running',
          runStatus: polled.runStatus,
          pricingNote: imageGenerationPricingNote(),
          state,
        })
      );
    }

    if (polled.status === 'failed') {
      const cursorCode = polled.error.code;
      if (directImageApiFallbackEnabled()) {
        try {
          const images = await generateBrandImagesViaDirectApi({ kind, state, count: 3 });
          if (images.length) {
            const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
            const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);
            console.info('[onboarding/generate-images/status]', {
              kind,
              jobId: brandImageJobLogId(job),
              runId: job.runId,
              mode: 'direct_api_fallback_after_cursor',
              cursorFailureCode: cursorCode,
              images: images.length,
            });
            return NextResponse.json(
              attachOnboardingResponseMeta({
                ok: true,
                status: 'done',
                images,
                pricingNote: imageGenerationPricingNote(),
                state: stateAfterBrandImages(stateWithUsage, kind, images),
              })
            );
          }
        } catch (fallbackErr) {
          const message =
            fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
          console.error('[onboarding/generate-images/status]', {
            kind,
            jobId: brandImageJobLogId(job),
            runId: job.runId,
            mode: 'direct_api_fallback_failed',
            cursorFailureCode: cursorCode,
            message: message.slice(0, 300),
          });
        }
      }

      await refundLegacyBrandImageUsage(job);
      console.error('[onboarding/generate-images/status]', {
        kind,
        jobId: brandImageJobLogId(job),
        runId: job.runId,
        ...brandImageErrorLogFields(cursorCode),
        cursorMessage: polled.error.message?.slice(0, 300),
      });
      return NextResponse.json(
        imageGenerationFailurePayload(kind, state, cursorCode, false, polled.error.message)
      );
    }

    const commit = await commitBrandImageGenerationUsage(job.usageKey, job);
    const stateWithUsage = stateWithCommittedBrandImageUsage(state, job.usageKey, commit);

    console.info('[onboarding/generate-images/status]', {
      kind,
      jobId: brandImageJobLogId(job),
      runId: job.runId,
      images: polled.images.length,
    });

    return NextResponse.json(
      attachOnboardingResponseMeta({
        ok: true,
        status: 'done',
        images: polled.images,
        pricingNote: imageGenerationPricingNote(),
        state: stateAfterBrandImages(stateWithUsage, kind, polled.images),
      })
    );
  } catch (err) {
    await refundLegacyBrandImageUsage(job);
    const classified =
      err instanceof AiImageGenerationError
        ? err
        : new AiImageGenerationError('image_provider_error', err instanceof Error ? err.message : 'failed');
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