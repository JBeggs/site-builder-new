import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState } from './types';
import { NEWS_MAGAZINE_BUSINESS_TYPE } from './onboarding-options';
import { buildNewsSettingsFromState, isNewsSite } from './onboarding-news';
import { AI_PLANS } from '@/config/ai-allowances';

describe('onboarding news site type', () => {
  it('detects news magazine selection', () => {
    const state = { ...emptyOnboardingState(), whatYouSell: NEWS_MAGAZINE_BUSINESS_TYPE, siteMode: 'news' as const };
    assert.ok(isNewsSite(state));
    const settings = buildNewsSettingsFromState({
      ...state,
      newsCoverageAreas: 'Hillcrest',
      newsSectionsRaw: 'Local, Sport',
      newsEditorsRaw: 'Sam Naidoo',
    });
    assert.equal(settings?.sections.length, 2);
    assert.equal(settings?.editors[0]?.name, 'Sam Naidoo');
  });

  it('news plan price is proposed above business tier', () => {
    assert.ok(AI_PLANS.news.priceZar > AI_PLANS.business.priceZar);
    assert.ok(AI_PLANS.news.monthlyEdits > AI_PLANS.business.monthlyEdits);
  });

  it('script enters news coverage after business type pick', () => {
    let state = {
      ...emptyOnboardingState(),
      phase: 'what_you_sell' as const,
      chatLanguage: 'en',
      companyName: 'Valley Voice',
      email: 'a@b.co',
      password: 'secret123',
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: '1', role: 'user', content: NEWS_MAGAZINE_BUSINESS_TYPE, createdAt: Date.now() }],
      state
    );
    assert.equal(turn.state.phase, 'news_coverage');
    assert.ok(turn.state.siteMode === 'news');
    assert.match(turn.assistantMessage, /areas|communities/i);
  });
});