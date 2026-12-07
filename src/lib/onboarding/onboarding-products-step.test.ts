import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage, type OnboardingState } from './types';
import { PRODUCTS_ADD_LATER_OPTION } from './onboarding-products';

function userMsg(content: string): ChatMessage {
  return { id: `u-${content.length}`, role: 'user', content, createdAt: Date.now() };
}

const atProducts = (): OnboardingState => ({
  ...emptyOnboardingState(),
  chatLanguage: 'en',
  phase: 'products',
  email: 'o@test.com',
  password: 'x',
  companyName: 'Shop',
  whatYouSell: 'Handmade goods',
  addressLine: 'Online only',
  contactEmail: 'o@test.com',
  contactPhoneSkipped: true,
  brandColor: '#4F46E5',
  layout: 'modern',
  productCollectStep: 'intro',
  products: [],
});

describe('onboarding products — no suggested defaults', () => {
  it('entering products phase does not seed Starter Bundle or any product', () => {
    const state = atProducts();
    const turn = runScriptedOnboardingTurn([], state);
    assert.equal(turn.state.products.length, 0);
    assert.ok(!turn.assistantMessage.includes('Starter Bundle'));
    assert.ok(!/I suggested a product/i.test(turn.assistantMessage));
  });

  it('add products later skips without creating placeholder products', () => {
    const turn = runScriptedOnboardingTurn([userMsg(PRODUCTS_ADD_LATER_OPTION)], atProducts());
    assert.equal(turn.state.products.length, 0);
    assert.equal(turn.state.productsSkipped, true);
    assert.equal(turn.state.phase, 'review');
  });

  it('owner-entered product is stored only after full guided input', () => {
    let state = atProducts();
    const steps = [
      userMsg('Lantern Mug'),
      userMsg('120'),
      userMsg('Wheel-thrown ceramic mug with speckled glaze.'),
      userMsg('Use this description'),
      userMsg('Skip'),
      userMsg('Skip'),
    ];
    for (const m of steps) {
      const turn = runScriptedOnboardingTurn([m], state);
      state = turn.state;
    }
    assert.equal(state.products.length, 1);
    assert.equal(state.products[0].name, 'Lantern Mug');
    assert.equal(state.products[0].price, '120');
    assert.ok(state.products[0].description.includes('speckled glaze'));
    assert.equal(state.products[0].confirmed, true);
  });
});