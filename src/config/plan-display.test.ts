import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planPublicLabel } from './plan-display';

describe('planPublicLabel', () => {
  it('marks News as Beta', () => {
    assert.match(planPublicLabel('news'), /Beta/);
    assert.equal(planPublicLabel('start'), 'Start');
  });
});