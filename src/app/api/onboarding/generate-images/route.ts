import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  refundOnboardingBrandImageEdit,
  reserveOnboardingBrandImageEdit,
} from '@/lib/server/onboarding-ai-usage';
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
  imageGenerationFailurePayload,
} from '@/lib/server/onboarding-generate-images-shared';

/** Start Cursor agent + reserve usage; full image work continues via status polling. */
export const maxDuration = 60;

function directImageApiFallbackEnabled(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim() && process.env.AI_IMAGE_MODEL?.trim());
}

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json({ error: 'Site is already configured' }, { status: 403 });
  }

  const body = (await request.json()) as {
    kind: 'logo' | 'banner';
    state?: OnboardingState;
  };
  const kind = body.kind;
  if (kind !== 'logo' && kind !== 'banner') {
    return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
  }

  const state = body.state || ({} as OnboardingState);
  if (state.brandImageCursorJob) {
    return NextResponse.json(
      { error: 'An image agent run is already in progress. Poll status until it completes.' },
      { status: 409 }
    );
  }

  const businessName = state.companyName || 'My shop';
  const whatYouSell = state.whatYouSell || state.description || 'products and services';
  const ownerLogoNotes = kind === 'logo' ? state.logoGenerationNotes : undefined;

  let consumptionId: string | undefined;
  let backendCommitted: boolean | undefined;
  let usageKey = '';

  try {
    if (!brandImageConfigured() && !mockApiEnabled()) {
      console.error('[onboarding/generate-images]', {
        kind,
        code: 'image_api_key_missing',
        providerCode: 'CURSOR_OR_AI_IMAGE_not_configured',
      });
      return NextResponse.json(
        imageGenerationFailurePayload(kind, state, 'image_api_key_missing')
      );
    }

    const reserved = await reserveOnboardingBrandImageEdit();
    usageKey = reserved.usageKey;
    if (!reserved.allowed) {
      console.error('[onboarding/generate-images]', {
        kind,
        code: 'image_allowance_exceeded',
        monthlyUsed: reserved.status?.monthlyUsed,
        monthlyLimit: reserved.status?.monthlyLimit,
      });
      return NextResponse.json({
        ...imageGenerationFailurePayload(kind, state, 'image_allowance_exceeded', true),
        usage: reserved.status,
      });
    }
    consumptionId = reserved.consumptionId;
    backendCommitted = reserved.backendCommitted;

    if (mockApiEnabled()) {
      const images = await generateOnboardingBrandImages({
        kind,
        businessName,
        whatYouSell,
        brandColor: state.brandColor,
        ownerLogoNotes,
        count: 3,
      });
      const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
      return NextResponse.json({
        ok: true,
        status: 'done',
        images,
        pricingNote: imageGenerationPricingNote(),
        state: {
          ...withExtra,
          pendingImageGeneration: undefined,
          brandImageGenerationStartedAt: undefined,
          imageGenerationFallback: false,
          imageGenerationError: undefined,
          ...(kind === 'logo'
            ? { generatedLogoCandidates: images, brandingStep: 'logo_pick' as const }
            : { generatedBannerCandidates: images, brandingStep: 'banner_pick' as const }),
        },
      });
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
          consumptionId,
          backendCommitted,
        });
        const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');
        console.info('[onboarding/generate-images]', {
          kind,
          mode: 'cursor_agent',
          jobId: brandImageJobLogId(job),
          modelUsed: job.modelUsed,
        });
        return NextResponse.json(
          {
            ok: true,
            status: 'running',
            pricingNote: imageGenerationPricingNote(),
            state: mergeJobIntoState(withExtra, job),
          },
          { status: 202 }
        );
      } catch (cursorErr) {
        const message = cursorErr instanceof Error ? cursorErr.message : String(cursorErr);
        console.error('[onboarding/generate-images] cursor_agent_start_failed', {
          kind,
          message: message.slice(0, 300),
        });
        if (!directImageApiFallbackEnabled()) {
          throw cursorErr;
        }
      }
    }

    if (!directImageApiFallbackEnabled()) {
      console.error('[onboarding/generate-images]', {
        kind,
        code: 'image_api_key_missing',
        providerCode: 'CURSOR_API_KEY_missing',
      });
      await refundOnboardingBrandImageEdit(usageKey, consumptionId, backendCommitted);
      return NextResponse.json(
        imageGenerationFailurePayload(kind, state, 'image_api_key_missing')
      );
    }

    const images = await generateOnboardingBrandImages({
      kind,
      businessName,
      whatYouSell,
      brandColor: state.brandColor,
      ownerLogoNotes,
      count: 3,
    });

    const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');

    return NextResponse.json({
      ok: true,
      status: 'done',
      images,
      pricingNote: imageGenerationPricingNote(),
      state: {
        ...withExtra,
        pendingImageGeneration: undefined,
        brandImageGenerationStartedAt: undefined,
        imageGenerationFallback: false,
        imageGenerationError: undefined,
        ...(kind === 'logo'
          ? { generatedLogoCandidates: images, brandingStep: 'logo_pick' as const }
          : { generatedBannerCandidates: images, brandingStep: 'banner_pick' as const }),
      },
    });
  } catch (err) {
    if (usageKey) {
      await refundOnboardingBrandImageEdit(usageKey, consumptionId, backendCommitted);
    }
    const classified =
      err instanceof AiImageGenerationError
        ? err
        : new AiImageGenerationError('image_provider_error', err instanceof Error ? err.message : 'failed');
    console.error('[onboarding/generate-images]', {
      kind,
      code: classified.code,
      providerStatus: classified.providerStatus,
      providerCode: classified.providerCode,
      providerMessage: classified.providerMessage?.slice(0, 200),
    });
    return NextResponse.json(imageGenerationFailurePayload(kind, state, classified.code));
  }
}