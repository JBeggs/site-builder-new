import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from './onboarding-field-validation';

describe('onboarding field validation', () => {
  it('parseEmailInput rejects garbage and accepts valid emails lowercased', () => {
    assert.equal(parseEmailInput('dfdf').ok, false);
    assert.equal(parseEmailInput('  ').ok, false);
    const ok = parseEmailInput('  Owner@Shop.CO.ZA ');
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.value, 'owner@shop.co.za');
  });

  it('parseSaPhoneInput accepts SA local and +27 formats', () => {
    assert.equal(parseSaPhoneInput('dfdf').ok, false);
    assert.ok(parseSaPhoneInput('082 123 4567').ok);
    assert.ok(parseSaPhoneInput('+27 82 123 4567').ok);
  });

  it('parseHttpUrlInput requires http(s) URL', () => {
    assert.equal(parseHttpUrlInput('facebook').ok, false);
    const u = parseHttpUrlInput('https://instagram.com/shop');
    assert.equal(u.ok, true);
  });
});