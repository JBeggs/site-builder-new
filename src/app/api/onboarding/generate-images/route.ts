import { NextResponse, after } from 'next/server';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import { stateForBrandImageStartRequest } from '@/lib/onboarding/onboarding-brand-image-api-state';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertOnboardingBrandImageEditAllowed } from '@/lib/server/onboarding-ai-usage';
import { commitBrandImageGenerationUsage } from '@/lib/server/onboarding-brand-image-usage';
import { generateOnboardingBrandImages } from '@/lib/server/ai-image-client';
import { AiImageGenerationError } from '@/lib/server/ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { recordPaidExtra } from '@/lib/onboarding/onboarding-pricing';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import {
  cursorBrandImageAvailable,
  mergeJobIntoState,
  startOnboardingBrandImageCursorJob,
  brandImageJobLogId,
} from '@/lib/server/onboarding-brand-image-cursor';
import {
  brandImageConfigured,
  directImageApiFallbackEnabled,
  generateBrandImagesViaDirectApi,
  httpStatusForImageGenerationFailurePayload,
  imageGenerationFailurePayload,
} from '@/lib/server/onboarding-generate-images-shared';
import { brandImageCursorJobIsStale } from '@/lib/onboarding/brand-image-job-client';
import { brandRepoCreateLogFields } from '@/lib/server/onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';
import { getBrandImageHealthReport } from '@/lib/server/onboarding-brand-image-health';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingBrandImageDoneJson } from '@/lib/server/brand-image-done-response';
import { writeBrandImageJobCache } from '@/lib/server/brand-image-job-result-store';
import { runBrandImageCursorJobToCache } from '@/lib/server/brand-image-job-runner';
import { logBrandImageFailure } from '@/lib/server/brand-image-debug';

/** Start Cursor agent + reserve usage; full image work continues via status polling. */
export const maxDuration = 60;

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'Site is already configured' },
        { httpStatus: 403, code: 'site_configured', message: 'Site is already configured' }
      ),
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    kind: 'logo' | 'banner';
    state?: OnboardingState;
  };
  const kind = body.kind;
  if (kind !== 'logo' && kind !== 'banner') {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'Invalid image kind.' },
        { httpStatus: 400, code: 'invalid_kind', message: 'kind must be logo or banner' }
      ),
      { status: 400 }
    );
  }

  const state: OnboardingState = {
    ...emptyOnboardingState(),
    ...stateForBrandImageStartRequest(body.state || emptyOnboardingState()),
  };

  const inFlightJob = (body.state as OnboardingState | undefined)?.brandImageCursorJob;
  if (
    inFlightJob &&
    !brandImageCursorJobIsStale(inFlightJob) &&
    inFlightJob.kind === kind
  ) {
    logBrandImageFailure('start', {
      kind,
      jobId: brandImageJobLogId(inFlightJob),
      runId: inFlightJob.runId,
      code: 'brand_image_job_in_progress',
      message: 'Active brandImageCursorJob on start request',
    });
    const blocked = attachOnboardingResponseMeta(
      {
        ok: false as const,
        status: 'running' as const,
        error: 'brand_image_job_in_progress',
        state: mergeJobIntoState(state, inFlightJob),
      },
      {
        step: 'start',
        httpStatus: 409,
        code: 'brand_image_job_in_progress',
        message: 'Brand image job already in progress for this kind',
      }
    );
    return NextResponse.json(blocked, { status: 409 });
  }
  const businessName = state.companyName || 'My shop';
  const whatYouSell = state.whatYouSell || state.description || 'products and services';
  const ownerLogoNotes = kind === 'logo' ? state.logoGenerationNotes : undefined;

  let usageKey = '';

  try {
    if (!brandImageConfigured() && !mockApiEnabled()) {
      const health = getBrandImageHealthReport();
      console.error('[onboarding/generate-images]', {
        kind,
        ...brandImageErrorLogFields('image_api_key_missing'),
        envPresent: health.env,
        capabilities: health.capabilities,
      });
      const body = imageGenerationFailurePayload(kind, state, 'image_api_key_missing', {
        step: 'start',
        debugMessage: 'No Cursor or direct image API configured',
      });
      return NextResponse.json(body, {
        status: httpStatusForImageGenerationFailurePayload(body),
      });
    }

    const allowance = await assertOnboardingBrandImageEditAllowed();
    usageKey = allowance.usageKey;
    if (!allowance.allowed) {
      console.error('[onboarding/generate-images]', {
        kind,
        ...brandImageErrorLogFields('image_allowance_exceeded'),
        monthlyUsed: allowance.status.monthlyUsed,
        monthlyLimit: allowance.status.monthlyLimit,
      });
      const body = {
        ...imageGenerationFailurePayload(kind, state, 'image_allowance_exceeded', {
          step: 'start',
          allowanceExceeded: true,
          debugMessage: `remaining=${allowance.status.totalRemaining} used=${allowance.status.monthlyUsed}/${allowance.status.monthlyLimit} credits=${allowance.status.creditBalance}`,
        }),
        usage: allowance.status,
      };
      return NextResponse.json(body, {
        status: httpStatusForImageGenerationFailurePayload(body),
      });
    }

    if (mockApiEnabled()) {
      const images = await generateOnboardingBrandImages({
        kind,
        businessName,
        whatYouSell,
        brandColor: state.brandColor,
        ownerLogoNotes,
        count: 3,
      });
      await commitBrandImageGenerationUsage(usageKey);
      const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
      return NextResponse.json(
        await onboardingBrandImageDoneJson({
          kind,
          state: withExtra,
          imageDataUrls: images,
          extra: { usage: allowance.status },
        })
      );
    }

    if (cursorBrandImageAvailable()) {
      try {
        const job = await startOnboardingBrandImageCursorJob({
          kind,
          businessName,
          whatYouSell,
          brandColor: state.brandColor,
          ownerLogoNotes,
          usageKey,
        });
        const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
        const merged = mergeJobIntoState(withExtra, job);
        await writeBrandImageJobCache(job, {
          status: 'running',
          updatedAt: new Date().toISOString(),
        });
        after(() => {
          runBrandImageCursorJobToCache(job, {
            kind,
            state: { ...emptyOnboardingState(), ...state, ...merged },
          }).catch((bgErr) => {
            logBrandImageFailure('after_job', {
              kind,
              jobId: brandImageJobLogId(job),
              message: bgErr instanceof Error ? bgErr.message.slice(0, 300) : String(bgErr),
            });
          });
        });
        console.info('[onboarding/generate-images]', {
          kind,
          mode: 'cursor_agent',
          jobId: brandImageJobLogId(job),
          runId: job.runId,
          modelUsed: job.modelUsed,
          ...brandRepoCreateLogFields(),
        });
        return NextResponse.json(
          attachOnboardingResponseMeta({
            ok: true,
            status: 'running',
            pricingNote: imageGenerationPricingNote(),
            state: merged,
          }),
          { status: 202 }
        );
      } catch (cursorErr) {
        const message = cursorErr instanceof Error ? cursorErr.message : String(cursorErr);
        const classified =
          cursorErr instanceof AiImageGenerationError
            ? cursorErr
            : new AiImageGenerationError('image_run_failed', message.slice(0, 300));
        const failBody = imageGenerationFailurePayload(kind, state, classified.code, {
          step: 'start_cursor_create',
          classified,
          debugMessage: classified.message,
        });
        return NextResponse.json(failBody, {
          status: httpStatusForImageGenerationFailurePayload(failBody),
        });
      }
    }

    if (directImageApiFallbackEnabled()) {
      const images = await generateBrandImagesViaDirectApi({ kind, state, count: 3 });
      await commitBrandImageGenerationUsage(usageKey);
      const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
      return NextResponse.json(
        await onboardingBrandImageDoneJson({
          kind,
          state: withExtra,
          imageDataUrls: images,
          extra: { usage: allowance.status },
        })
      );
    }

    console.error('[onboarding/generate-images]', {
      kind,
      ...brandImageErrorLogFields('image_api_key_missing'),
      reason: 'no_cursor_and_no_direct_api',
    });
    const missingBody = imageGenerationFailurePayload(kind, state, 'image_api_key_missing', {
      step: 'start',
      debugMessage: 'No Cursor agent and no direct image API',
    });
    return NextResponse.json(missingBody, {
      status: httpStatusForImageGenerationFailurePayload(missingBody),
    });
  } catch (err) {
    const classified =
      err instanceof AiImageGenerationError
        ? err
        : new AiImageGenerationError('image_provider_error', err instanceof Error ? err.message : 'failed');
    console.error('[onboarding/generate-images]', {
      kind,
      ...brandImageErrorLogFields(classified.code),
      providerStatus: classified.providerStatus,
      providerCode: classified.providerCode,
      providerMessage: classified.providerMessage?.slice(0, 200),
    });
    const failBody = imageGenerationFailurePayload(kind, state, classified.code, {
      step: 'start',
      classified,
      debugMessage: classified.message,
    });
    return NextResponse.json(failBody, {
      status: httpStatusForImageGenerationFailurePayload(failBody),
    });
  }
}