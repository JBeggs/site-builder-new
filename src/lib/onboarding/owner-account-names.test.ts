import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseOwnerAccountNames } from './owner-account-names';

describe('parseOwnerAccountNames', () => {
  it('parses first and last name', () => {
    assert.deepEqual(parseOwnerAccountNames('Alex Johnson'), {
      firstName: 'Alex',
      lastName: 'Johnson',
    });
  });

  it('rejects single token', () => {
    assert.equal(parseOwnerAccountNames('Alex'), null);
  });
});