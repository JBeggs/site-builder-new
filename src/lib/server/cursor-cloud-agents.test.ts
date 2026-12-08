import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeCursorRunPayload } from './cursor-cloud-agents';

describe('cursor cloud agents parsing', () => {
  it('reads nested run status from get_run payloads', () => {
    const parsed = normalizeCursorRunPayload({
      run: { id: 'run-1', status: 'RUNNING', result: 'Working' },
    });
    assert.equal(parsed.status, 'RUNNING');
    assert.equal(parsed.id, 'run-1');
  });

  it('reads flat run payloads', () => {
    const parsed = normalizeCursorRunPayload({ id: 'run-2', status: 'FINISHED' });
    assert.equal(parsed.status, 'FINISHED');
  });
});