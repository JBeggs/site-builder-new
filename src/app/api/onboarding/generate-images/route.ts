import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  onboardingAiUsageKey,
  refundReservedAiEdit,
  reserveOnboardingAiEdit,
} from '@/lib/server/ai-usage-guard';
import { aiConfigured } from '@/lib/server/ai-client';
import {
  AiImageModelError,
  generateOnboardingBrandImages,
} from '@/lib/server/ai-image-client';
import { imageGenerationPricingNote } from '@/lib/onboarding/onboarding-pricing';
import { recordPaidExtra } from '@/lib/onboarding/onboarding-pricing';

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
  let usageKey: string | null = null;

  try {
    if (aiConfigured()) {
      usageKey = await onboardingAiUsageKey();
      const reserved = await reserveOnboardingAiEdit(usageKey);
      consumptionId = reserved.consumptionId;
      backendCommitted = reserved.backendCommitted;
    }

    const images = await generateOnboardingBrandImages({
      kind,
      businessName,
      whatYouSell,
      brandColor: state.brandColor,
      count: 3,
    });

    const { state: withExtra } = recordPaidExtra(state, 'ai_image_generation');

    return NextResponse.json({
      images,
      pricingNote: imageGenerationPricingNote(),
      state: {
        ...withExtra,
        pendingImageGeneration: undefined,
        imageGenerationFallback: false,
        ...(kind === 'logo'
          ? { generatedLogoCandidates: images, brandingStep: 'logo_pick' as const }
          : { generatedBannerCandidates: images, brandingStep: 'banner_pick' as const }),
      },
    });
  } catch (err) {
    if (consumptionId && usageKey) {
      await refundReservedAiEdit(usageKey, undefined, consumptionId, backendCommitted).catch(
        () => undefined
      );
    }
    if (isAiAllowanceError(err)) {
      return aiAllowanceResponse(err);
    }
    if (err instanceof AiImageModelError || !aiConfigured()) {
      return NextResponse.json({
        fallback: true,
        error: err instanceof Error ? err.message : 'Image generation unavailable',
        pricingNote: imageGenerationPricingNote(),
        state: {
          ...state,
          pendingImageGeneration: undefined,
          imageGenerationFallback: true,
        },
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Generation failed' },
      { status: 500 }
    );
  }
}