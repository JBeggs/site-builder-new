import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** Mirror client unwrapList in api.ts */
function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as { data?: T[]; results?: T[] };
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.results)) return obj.results;
  }
  return [];
}

describe('public API product list parsing', () => {
  it('reads success wrapper data array from 3pillars public products', () => {
    const payload = {
      success: true,
      data: [{ id: '1', name: 'test', slug: 'test' }],
      pagination: { total: 1 },
    };
    const rows = unwrapList<typeof payload.data[0]>(payload);
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.name, 'test');
  });

  it('still supports results pagination shape', () => {
    const rows = unwrapList<{ id: string }>({ count: 1, results: [{ id: 'a' }] });
    assert.equal(rows[0]?.id, 'a');
  });
});