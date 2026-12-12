import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { propagateAnswerFixSideEffects } from './answer-fix-propagate';
import { emptyOnboardingState } from './types';

describe('propagateAnswerFixSideEffects', () => {
  it('keeps description in sync when whatYouSell changes', () => {
    const before = { ...emptyOnboardingState(), whatYouSell: 'Bread', description: 'Bread' };
    const mid = { ...before, whatYouSell: 'Honey', description: 'Bread' };
    const next = propagateAnswerFixSideEffects(mid, 'whatYouSell', 'Honey', before);
    assert.equal(next.description, 'Honey');
  });

  it('updates aboutContent and prefixes when about page fix is applied', () => {
    const before = {
      ...emptyOnboardingState(),
      pageContent: {
        about: { title: 'About', heading: 'About Old Co', intro: 'Old Co bakes daily.' },
      },
    };
    const mid = {
      ...before,
      pageContent: {
        about: { title: 'About', heading: 'About New Co', intro: 'New Co bakes daily.' },
      },
      aboutContent: 'Old intro',
    };
    const next = propagateAnswerFixSideEffects(
      mid,
      'pageContent.about',
      JSON.stringify({
        title: 'About',
        heading: 'About New Co',
        intro: 'New Co bakes daily.',
      }),
      before
    );
    assert.equal(next.aboutContent, 'New Co bakes daily.');
  });

  it('replaces the old company name in page heroes when companyName changes', () => {
    const before = {
      ...emptyOnboardingState(),
      companyName: 'Sunrise',
      pageContent: {
        about: { title: 'About', heading: 'About Sunrise', intro: 'Sunrise rocks.' },
        contact: { title: 'Contact', heading: 'Contact Sunrise', intro: 'Reach Sunrise.' },
      },
    };
    const mid = { ...before, companyName: 'Sunset' };
    const next = propagateAnswerFixSideEffects(mid, 'companyName', 'Sunset', before);
    assert.equal(next.pageContent?.about?.heading, 'About Sunset');
    assert.match(next.pageContent?.contact?.intro || '', /Sunset/);
  });
});