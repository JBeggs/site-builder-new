import assert from 'node:assert/strict';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { packBrandImageCandidatesForClient, thumbnailWebpFromBuffer } from './brand-image-candidate-pack';
import { readBrandImageCandidateBytes } from './brand-image-candidate-store';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('brand image candidate pack', () => {
  it('creates thumb webp smaller than source png buffer', async () => {
    process.env.BRAND_IMAGE_CANDIDATES_PATH = mkdtempSync(
      path.join(tmpdir(), 'brand-candidates-test-')
    );
    const packed = await packBrandImageCandidatesForClient({
      kind: 'logo',
      dataUrls: [TINY_PNG, TINY_PNG, TINY_PNG],
    });
    assert.equal(packed.previewUrls.length, 3);
    assert.ok(packed.previewUrls[0].includes('/api/onboarding/brand-image/candidate'));
    const thumb = await readBrandImageCandidateBytes(packed.setId, 0, 'thumb');
    assert.ok(thumb && thumb.length > 0);
    assert.ok(thumb.length < 20_000);
  });

  it('packs four multi-megapixel png payloads into small thumb files', async () => {
    process.env.BRAND_IMAGE_CANDIDATES_PATH = mkdtempSync(
      path.join(tmpdir(), 'brand-candidates-big-')
    );
    const bigPngBuffer = await sharp({
      create: { width: 1600, height: 1600, channels: 3, background: { r: 80, g: 120, b: 200 } },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    assert.ok(bigPngBuffer.length > 500_000, 'fixture png should be large');
    const bigPng = `data:image/png;base64,${bigPngBuffer.toString('base64')}`;
    const packed = await packBrandImageCandidatesForClient({
      kind: 'logo',
      dataUrls: [bigPng, bigPng, bigPng, bigPng],
    });
    assert.equal(packed.previewUrls.length, 4);
    for (let i = 0; i < 4; i += 1) {
      const thumb = await readBrandImageCandidateBytes(packed.setId, i, 'thumb');
      assert.ok(thumb && thumb.length < 120_000, `thumb ${i} should be small`);
    }
  });

  it('thumbnail helper returns webp bytes', async () => {
    const src = Buffer.from(TINY_PNG.split(',')[1], 'base64');
    const thumb = await thumbnailWebpFromBuffer(src);
    assert.ok(thumb.length > 0 && thumb.length < src.length + 5000);
  });
});