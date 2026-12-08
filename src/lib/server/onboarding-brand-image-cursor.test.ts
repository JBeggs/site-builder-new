import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  pickBrandImageArtifactPaths,
  bytesToDataUrl,
} from './onboarding-brand-image-cursor';

describe('onboarding brand image cursor artifacts', () => {
  it('picks numbered logo and banner paths for a file stem', () => {
    const stem = 'karoo-honey-a1b2';
    const items = [
      { path: `artifacts/onboarding-brand/${stem}-logo-2.png` },
      { path: `artifacts/onboarding-brand/${stem}-logo-1.png` },
      { path: `onboarding-brand/${stem}-logo-3.png` },
      { path: `other/${stem}-logo-1.png` },
      { path: `artifacts/onboarding-brand/${stem}-banner-1.jpg` },
    ];
    const logos = pickBrandImageArtifactPaths(items, stem, 'logo');
    assert.deepEqual(logos, [
      `artifacts/onboarding-brand/${stem}-logo-1.png`,
      `artifacts/onboarding-brand/${stem}-logo-2.png`,
      `onboarding-brand/${stem}-logo-3.png`,
    ]);
    const banners = pickBrandImageArtifactPaths(items, stem, 'banner');
    assert.deepEqual(banners, [`artifacts/onboarding-brand/${stem}-banner-1.jpg`]);
  });

  it('bytesToDataUrl encodes png', () => {
    const url = bytesToDataUrl(Buffer.from('x'), 'image/png');
    assert.match(url, /^data:image\/png;base64,/);
  });
});