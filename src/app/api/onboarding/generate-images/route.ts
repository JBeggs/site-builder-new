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
  imageGenerationFailurePayload,
} from '@/lib/server/onboarding-generate-images-shared';
import { brandRepoCreateLogFields } from '@/lib/server/onboarding-brand-image-cursor';
import { brandImageErrorLogFields } from '@/lib/server/brand-image-public-error';
import { getBrandImageHealthReport } from '@/lib/server/onboarding-brand-image-health';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingBrandImageDoneJson } from '@/lib/server/brand-image-done-response';
import { writeBrandImageJobCache } from '@/lib/server/brand-image-job-result-store';
import { runBrandImageCursorJobToCache } from '@/lib/server/brand-image-job-runner';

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
      return NextResponse.json(
        imageGenerationFailurePayload(kind, state, 'image_api_key_missing')
      );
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
      return NextResponse.json({
        ...imageGenerationFailurePayload(
          kind,
          state,
          'image_allowance_exceeded',
          true,
          `remaining=${allowance.status.totalRemaining} used=${allowance.status.monthlyUsed}/${allowance.status.monthlyLimit} credits=${allowance.status.creditBalance}`
        ),
        usage: allowance.status,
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
            console.error('[onboarding/generate-images] background_job_failed', {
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
        console.error('[onboarding/generate-images] cursor_agent_start_failed', {
          kind,
          ...brandImageErrorLogFields(classified.code),
          providerStatus: classified.providerStatus,
          message: classified.message.slice(0, 300),
        });
        if (!directImageApiFallbackEnabled()) {
          return NextResponse.json(
            imageGenerationFailurePayload(
              kind,
              state,
              classified.code,
              false,
              classified.message,
              classified
            )
          );
        }
      }
    }

    if (!directImageApiFallbackEnabled()) {
      console.error('[onboarding/generate-images]', {
        kind,
        ...brandImageErrorLogFields('image_api_key_missing'),
        reason: 'cursor_unavailable_and_no_direct_api',
      });
      return NextResponse.json(
        imageGenerationFailurePayload(kind, state, 'image_api_key_missing')
      );
    }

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
    return NextResponse.json(
      imageGenerationFailurePayload(
        kind,
        state,
        classified.code,
        false,
        classified.message,
        classified
      )
    );
  }
}