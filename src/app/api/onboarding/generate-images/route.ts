import { NextResponse } from 'next/server';
import type { OnboardingState } from '@/lib/onboarding/types';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  refundOnboardingBrandImageEdit,
  reserveOnboardingBrandImageEdit,
} from '@/lib/server/onboarding-ai-usage';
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
  let usageKey = '';

  try {
    if (aiConfigured()) {
      const reserved = await reserveOnboardingBrandImageEdit();
      usageKey = reserved.usageKey;
      if (!reserved.allowed) {
        return NextResponse.json({
          allowanceExceeded: true,
          usage: reserved.status,
          state: {
            ...state,
            pendingImageGeneration: undefined,
            imageGenerationFallback: true,
          },
        });
      }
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
    if (usageKey) {
      await refundOnboardingBrandImageEdit(usageKey, consumptionId, backendCommitted);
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