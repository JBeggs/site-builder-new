import sharp from 'sharp';
import type { OnboardingBrandImageCursorJob } from './onboarding-brand-image-cursor';
import { brandImageCandidateApiUrl } from './brand-image-candidate-sign';
import {
  createBrandImageCandidateSetId,
  writeBrandImageCandidateSet,
} from './brand-image-candidate-store';

const THUMB_MAX_PX = 512;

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

/** Persist full + thumb files; return small signed API URLs for the picker (not inline base64). */
export async function packBrandImageCandidatesForClient(params: {
  kind: 'logo' | 'banner';
  dataUrls: string[];
  job?: OnboardingBrandImageCursorJob;
  /** Serverless: embed small webp previews in JSON (survives cross-instance /tmp). */
  inlinePreviewDataUrls?: boolean;
}): Promise<{ setId: string; previewUrls: string[]; fullUrls: string[] }> {
  const setId = await createBrandImageCandidateSetId();
  const fullBuffers: Buffer[] = [];
  const thumbBuffers: Buffer[] = [];

  for (const dataUrl of params.dataUrls.slice(0, 4)) {
    const { buffer } = parseImageDataUrl(dataUrl);
    fullBuffers.push(buffer);
    thumbBuffers.push(await thumbnailWebpFromBuffer(buffer));
  }

  await writeBrandImageCandidateSet({
    setId,
    meta: {
      kind: params.kind,
      createdAt: new Date().toISOString(),
      count: fullBuffers.length,
      job: params.job
        ? {
            agentId: params.job.agentId,
            runId: params.job.runId,
            fileStem: params.job.fileStem,
            kind: params.job.kind,
          }
        : undefined,
    },
    fullBuffers,
    thumbBuffers,
  });

  const previewUrls = params.inlinePreviewDataUrls
    ? thumbBuffers.map(
        (buf) => `data:image/webp;base64,${buf.toString('base64')}`
      )
    : fullBuffers.map((_, i) => brandImageCandidateApiUrl(setId, i, 'thumb'));
  const fullUrls = fullBuffers.map((_, i) => brandImageCandidateApiUrl(setId, i, 'full'));
  return { setId, previewUrls, fullUrls };
}