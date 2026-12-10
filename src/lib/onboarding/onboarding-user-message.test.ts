import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  logoAllowanceExceededMessage,
  userMessageDisplayText,
} from './onboarding-user-message';

describe('onboarding user message display', () => {
  it('shows option labels instead of internal quick-reply tokens', () => {
    assert.equal(
      userMessageDisplayText('Generate logo with AI', 'logo'),
      'Generate logo with AI'
    );
    assert.equal(userMessageDisplayText('__gen_logo__', 'logo'), 'Generate logo with AI');
    assert.equal(userMessageDisplayText('__gen_logo__', 'logo', 'af'), 'Genereer logo met KI');
    assert.equal(userMessageDisplayText('Skip', 'logo'), 'Skip');
    assert.equal(userMessageDisplayText('skip', 'logo'), 'Skip');
  });

  it('formats palette protocol as brand colours in chat (no raw palette: tokens)', () => {
    const onLogo = userMessageDisplayText('palette:rose', 'logo');
    assert.match(onLogo, /^Brand colours:/);
    assert.doesNotMatch(onLogo, /palette:rose/);
    const onColors = userMessageDisplayText('palette:rose', 'brand_colors');
    assert.match(onColors, /^Brand colours:/);
  });

  it('logo allowance message is friendly and mentions upload/skip', () => {
    const msg = logoAllowanceExceededMessage({
      kind: 'logo',
      monthlyUsed: 10,
      monthlyLimit: 10,
    });
    assert.ok(msg.includes('10 of 10'));
    assert.ok(/upload|skip/i.test(msg));
    assert.ok(!/Upgrade your plan/i.test(msg));
  });
});