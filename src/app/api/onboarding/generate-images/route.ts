import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  refundOnboardingBrandImageEdit,
  reserveOnboardingBrandImageEdit,
} from '@/lib/server/onboarding-ai-usage';
import { aiConfigured } from '@/lib/server/ai-client';
import { generateOnboardingBrandImages } from '@/lib/server/ai-image-client';
import { AiImageGenerationError } from '@/lib/server/ai-image-errors';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { recordPaidExtra } from '@/lib/onboarding/onboarding-pricing';

function failurePayload(
  kind: 'logo' | 'banner',
  state: OnboardingState,
  errorCode: import('@/lib/server/ai-image-errors').AiImageErrorCode,
  allowanceExceeded = false
) {
  return {
    ok: false,
    fallback: true,
    errorCode,
    allowanceExceeded,
    pricingNote: imageGenerationPricingNote(),
    state: {
      ...state,
      pendingImageGeneration: undefined,
      imageGenerationFallback: true,
      imageGenerationError: { kind, code: errorCode },
    },
  };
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
  const businessName = state.companyName || 'My shop';
  const whatYouSell = state.whatYouSell || state.description || 'products and services';

  let consumptionId: string | undefined;
  let backendCommitted: boolean | undefined;
  let usageKey = '';

  try {
    if (!aiConfigured()) {
      console.error('[onboarding/generate-images]', {
        kind,
        code: 'image_api_key_missing',
        providerCode: 'AI_API_KEY_missing',
      });
      return NextResponse.json(
        failurePayload(kind, state, 'image_api_key_missing')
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
        ...failurePayload(kind, state, 'image_allowance_exceeded', true),
        usage: reserved.status,
      });
    }
    consumptionId = reserved.consumptionId;
    backendCommitted = reserved.backendCommitted;

    const images = await generateOnboardingBrandImages({
      kind,
      businessName,
      whatYouSell,
      brandColor: state.brandColor,
      count: 3,
    });

    const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');

    return NextResponse.json({
      ok: true,
      images,
      pricingNote: imageGenerationPricingNote(),
      state: {
        ...withExtra,
        pendingImageGeneration: undefined,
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
    return NextResponse.json(failurePayload(kind, state, classified.code));
  }
}