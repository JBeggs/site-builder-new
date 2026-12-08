import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState } from './types';
import {
  applyImageUploadToState,
  imageUploadChatLabel,
  ONBOARDING_LOGO_IMAGE_TOKEN,
  outboundTokenForImageUpload,
} from './onboarding-image-upload-turn';
import { onboardingMessagesForScriptedApi, scrubChatMessageContentForServer } from './onboarding-chat-image-sanitize';
import { sanitizeOnboardingMessagesForServer } from './sanitize-draft';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { shouldShowBrandImageGenerationError } from './brand-image-generation';

const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('onboarding image upload chat', () => {
  it('labels uploads in all scripted languages', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      const label = imageUploadChatLabel(lang, 'logo');
      assert.ok(label.length > 3);
      assert.ok(!label.startsWith('data:image'));
    }
  });

  it('never sends base64 in scripted API messages', () => {
    const api = onboardingMessagesForScriptedApi([
      {
        id: '1',
        role: 'user',
        content: imageUploadChatLabel('en', 'logo'),
        createdAt: 1,
        imageAttachmentId: 'obimg_x',
        imageAttachmentKind: 'logo',
      },
    ]);
    assert.equal(api[0]?.content, ONBOARDING_LOGO_IMAGE_TOKEN);
    assert.ok(!JSON.stringify(api).includes('base64'));
  });

  it('scrubs data URLs from server-bound chat lines', () => {
    const out = scrubChatMessageContentForServer(tinyPng, 'logo');
    assert.ok(!out.includes('base64'));
    assert.match(out, /logo/i);
  });

  it('sanitize progress messages drops attachment ids', () => {
    const out = sanitizeOnboardingMessagesForServer([
      { id: '1', role: 'user', content: tinyPng, createdAt: 1, imageAttachmentId: 'x' },
    ]);
    assert.equal(out[0]?.imageAttachmentId, undefined);
    assert.ok(!out[0]?.content.includes('base64'));
  });

  it('script accepts logo upload token from state', () => {
    const contextSkipped = {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    };
    const base = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      chatLanguage: 'en' as const,
      email: 'o@test.co.za',
      password: 'secret12',
      companyName: 'Shop',
      whatYouSell: 'Goods',
      addressLine: '1 Rd',
      contactEmail: 'c@t.co',
      contactPhoneSkipped: true,
      brandColor: '#4F46E5',
      brandColorsConfirmed: true,
      contextSkipped,
      brandingStep: 'logo_intro' as const,
      logoDataUrl: tinyPng,
    };
    const turn = runScriptedOnboardingTurn(
      [
        {
          id: 'u1',
          role: 'user',
          content: outboundTokenForImageUpload('logo'),
          createdAt: 1,
        },
      ],
      base
    );
    assert.equal(turn.state.logoDataUrl, tinyPng);
    assert.equal(turn.state.brandingStep, 'banner_intro');
    assert.equal(turn.state.imageGenerationError, undefined);
    assert.equal(shouldShowBrandImageGenerationError(turn.state), false);
  });

  it('clears logo agent error after upload when generation had failed', () => {
    const contextSkipped = {
      target_customers: true,
      tone: true,
      usp: true,
      service_area: true,
      hours: true,
      social: true,
      cta: true,
    };
    const base = {
      ...emptyOnboardingState(),
      phase: 'logo' as const,
      chatLanguage: 'en' as const,
      email: 'o@test.co.za',
      password: 'secret12',
      companyName: 'Shop',
      whatYouSell: 'Goods',
      addressLine: '1 Rd',
      contactEmail: 'c@t.co',
      contactPhoneSkipped: true,
      brandColor: '#4F46E5',
      brandColorsConfirmed: true,
      contextSkipped,
      brandingStep: 'logo_intro' as const,
      logoDataUrl: tinyPng,
      imageGenerationError: {
        kind: 'logo' as const,
        code: 'image_run_failed' as const,
      },
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: outboundTokenForImageUpload('logo'), createdAt: 1 }],
      base
    );
    assert.equal(turn.state.brandingStep, 'banner_intro');
    assert.equal(turn.state.imageGenerationError, undefined);
    assert.equal(shouldShowBrandImageGenerationError(turn.state), false);
  });

  it('applyImageUploadToState sets logo on state', () => {
    const next = applyImageUploadToState(emptyOnboardingState(), 'logo', tinyPng);
    assert.equal(next.logoDataUrl, tinyPng);
  });
});