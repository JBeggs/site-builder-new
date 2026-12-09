import sharp from 'sharp';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { createBrandImageCandidateSetId } from './brand-image-candidate-store';

const THUMB_MAX_PX = 320;

export function parseImageDataUrl(dataUrl: string): { mime: string; buffer: Buffer } {
  const comma = dataUrl.indexOf(',');
  if (comma < 0 || !dataUrl.startsWith('data:')) {
    throw new Error('invalid_image_data_url');
  }
  const header = dataUrl.slice(5, comma);
  const mime = header.replace(/;base64$/i, '');
  if (!mime || !header.endsWith(';base64')) {
    throw new Error('invalid_image_data_url');
  }
  return {
    mime,
    buffer: Buffer.from(dataUrl.slice(comma + 1), 'base64'),
  };
}

export async function thumbnailWebpFromBuffer(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize(THUMB_MAX_PX, THUMB_MAX_PX, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
}

function bufferToDataUrl(mime: string, buffer: Buffer): string {
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

/**
 * Instance-independent previews: compact webp thumbs + full data URLs in the done JSON.
 * Client stashes these in memory (never localStorage). No /tmp or candidate HTTP route.
 */
export async function packBrandImageCandidatesForClient(params: {
  kind: 'logo' | 'banner';
  dataUrls: string[];
  job?: OnboardingBrandImageCursorJob;
}): Promise<{ setId: string; previewUrls: string[]; fullUrls: string[] }> {
  const setId = await createBrandImageCandidateSetId();
  const previewUrls: string[] = [];
  const fullUrls: string[] = [];

  for (const dataUrl of params.dataUrls.slice(0, 4)) {
    const { mime, buffer } = parseImageDataUrl(dataUrl);
    const thumb = await thumbnailWebpFromBuffer(buffer);
    previewUrls.push(bufferToDataUrl('image/webp', thumb));
    fullUrls.push(bufferToDataUrl(mime || 'image/png', buffer));
  }

  void params.kind;
  void params.job;

  return { setId, previewUrls, fullUrls };
}