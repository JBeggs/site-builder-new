import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  pathnameBlockedByLegacyBuilderProxy,
  storefrontManagerReturnPath,
} from './legacy-builder-proxy';

describe('storefrontManagerReturnPath', () => {
  it('uses /owner when next is a legacy builder path', () => {
    assert.equal(storefrontManagerReturnPath('/dashboard'), '/owner');
    assert.equal(storefrontManagerReturnPath('/settings'), '/owner');
    assert.equal(storefrontManagerReturnPath(null), '/owner');
  });

  it('keeps safe next paths', () => {
    assert.equal(storefrontManagerReturnPath('/owner'), '/owner');
    assert.equal(storefrontManagerReturnPath('/owner?tab=orders'), '/owner?tab=orders');
    assert.equal(storefrontManagerReturnPath('/products'), '/products');
  });
});

describe('pathnameBlockedByLegacyBuilderProxy', () => {
  it('blocks legacy prefixes', () => {
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/dashboard'), true);
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/owner'), false);
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/products'), false);
  });
});