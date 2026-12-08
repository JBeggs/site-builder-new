import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveDarkMode } from './constants';

describe('theme preference', () => {
  it('respects explicit light and dark', () => {
    assert.equal(resolveDarkMode('light'), false);
    assert.equal(resolveDarkMode('dark'), true);
  });
});