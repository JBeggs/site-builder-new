import { createHash, randomBytes } from 'crypto';
import type { OnboardingState } from '@/lib/onboarding/types';
import {
  createCursorCloudAgent,
  cursorApiConfigured,
  downloadCursorArtifactBytes,
  fetchCursorRun,
  listCursorArtifacts,
} from './cursor-cloud-agents';
import {
  AiImageGenerationError,
  classifyCursorAgentCreateFailure,
  classifyImageThrownError,
} from './ai-image-errors';
import { brandRepoUrl } from './onboarding-brand-repo';
import { formatOwnerLogoNotesForPrompt } from '@/lib/onboarding/logo-generation-notes';

export const BRAND_IMAGE_ARTIFACT_DIR = 'onboarding-brand';
export const BRAND_IMAGE_JOB_TIMEOUT_MS = 15 * 60 * 1000;

export type OnboardingBrandImageCursorJob = {
  kind: 'logo' | 'banner';
  agentId: string;
  runId: string;
  fileStem: string;
  modelUsed: string;
  startedAt: number;
  usageKey: string;
  consumptionId?: string;
  backendCommitted?: boolean;
};

function slugStem(name: string): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'shop';
  return `${base}-${randomBytes(4).toString('hex')}`;
}

function branchRef(): string {
  return (process.env.CURSOR_BRAND_REPO_BRANCH || process.env.CURSOR_RESEARCH_BRANCH || 'main').trim();
}

export function buildLogoPrompt(params: {
  businessName: string;
  whatYouSell: string;
  brandColor: string;
  fileStem: string;
  branch: string;
  ownerLogoNotes?: string;
}): string {
  const notesLine = formatOwnerLogoNotesForPrompt(params.ownerLogoNotes);
  return `You are a brand designer helping a small business onboarding flow.

Business name: ${params.businessName}
What they sell: ${params.whatYouSell}
Brand colour (use as accent): ${params.brandColor}
${notesLine ? `${notesLine}\n` : ''}
Create **three distinct** simple flat logo options (square ~512×512, PNG). Each should work on light backgrounds with no watermark text unrelated to the business.

Save exactly three files (inspect onboarding-brand/ and use free -1, -2, -3 slots):
  onboarding-brand/${params.fileStem}-logo-1.png
  onboarding-brand/${params.fileStem}-logo-2.png
  onboarding-brand/${params.fileStem}-logo-3.png

Do not add other files. Commit and push **only** those three PNGs to Git branch "${params.branch}" (integration branch the site reads).
The publishing system imports them from Cursor run artifacts when the run finishes.`;
}

function buildBannerPrompt(params: {
  businessName: string;
  whatYouSell: string;
  brandColor: string;
  fileStem: string;
  branch: string;
}): string {
  return `You are a brand designer helping a small business website onboarding.

Business name: ${params.businessName}
What they sell: ${params.whatYouSell}
Brand colour: ${params.brandColor}

Create **three distinct** wide hero banners (~1536×512 or similar landscape PNG) for a storefront homepage. No tiny unreadable text; no stock watermarks.

Save exactly:
  onboarding-brand/${params.fileStem}-banner-1.png
  onboarding-brand/${params.fileStem}-banner-2.png
  onboarding-brand/${params.fileStem}-banner-3.png

Commit and push only those three PNGs to Git branch "${params.branch}".`;
}

export function pickBrandImageArtifactPaths(
  items: { path?: string }[],
  fileStem: string,
  kind: 'logo' | 'banner'
): string[] {
  const prefix = `${fileStem}-${kind}-`;
  const found = new Set<string>();
  for (const item of items) {
    const p = (item.path || '').replace(/\\/g, '/');
    if (!p) continue;
    const base = p.split('/').pop() || '';
    if (!p.includes(`${BRAND_IMAGE_ARTIFACT_DIR}/`)) continue;
    if (!base.toLowerCase().startsWith(prefix)) continue;
    if (!/\.(png|jpg|jpeg|webp)$/i.test(base)) continue;
    found.add(p);
  }
  return [...found].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function mimeForPath(path: string): string {
  const low = path.toLowerCase();
  if (low.endsWith('.png')) return 'image/png';
  if (low.endsWith('.jpg') || low.endsWith('.jpeg')) return 'image/jpeg';
  if (low.endsWith('.webp')) return 'image/webp';
  return 'image/png';
}

export function bytesToDataUrl(buf: Buffer, mime: string): string {
  return `data:${mime};base64,${buf.toString('base64')}`;
}

export function cursorBrandImageAvailable(): boolean {
  return cursorApiConfigured();
}

export async function startOnboardingBrandImageCursorJob(params: {
  kind: 'logo' | 'banner';
  businessName: string;
  whatYouSell: string;
  brandColor?: string;
  ownerLogoNotes?: string;
  usageKey: string;
  consumptionId?: string;
  backendCommitted?: boolean;
}): Promise<OnboardingBrandImageCursorJob> {
  const fileStem = slugStem(params.businessName);
  const brandColor = params.brandColor || '#4F46E5';
  const branch = branchRef();
  const repoUrl = brandRepoUrl();
  const promptParams = {
    businessName: params.businessName,
    whatYouSell: params.whatYouSell,
    brandColor,
    fileStem,
    branch,
  };
  const prompt =
    params.kind === 'logo'
      ? buildLogoPrompt({ ...promptParams, ownerLogoNotes: params.ownerLogoNotes })
      : buildBannerPrompt(promptParams);

  try {
    const launched = await createCursorCloudAgent({
      prompt,
      repoUrl,
      startingRef: branch,
      autoCreatePR: false,
    });
    if (!launched.agentId || !launched.runId) {
      throw new AiImageGenerationError(
        'image_run_failed',
        'Cursor agent started without run id'
      );
    }
    return {
      kind: params.kind,
      agentId: launched.agentId,
      runId: launched.runId,
      fileStem,
      modelUsed: launched.modelUsed,
      startedAt: Date.now(),
      usageKey: params.usageKey,
      consumptionId: params.consumptionId,
      backendCommitted: params.backendCommitted,
    };
  } catch (err) {
    throw classifyCursorAgentCreateFailure(err);
  }
}

export type BrandImageCursorPollResult =
  | { status: 'running'; runStatus?: string }
  | { status: 'failed'; error: AiImageGenerationError }
  | { status: 'done'; images: string[] };

export async function pollOnboardingBrandImageCursorJob(
  job: OnboardingBrandImageCursorJob
): Promise<BrandImageCursorPollResult> {
  if (Date.now() - job.startedAt > BRAND_IMAGE_JOB_TIMEOUT_MS) {
    return {
      status: 'failed',
      error: new AiImageGenerationError('image_timeout', 'Cursor run timed out'),
    };
  }

  try {
    const run = await fetchCursorRun(job.agentId, job.runId);
    const runStatus = (run.status || '').toUpperCase();
    if (
      runStatus === 'CREATING' ||
      runStatus === 'RUNNING' ||
      runStatus === 'QUEUED' ||
      runStatus === 'PENDING'
    ) {
      return { status: 'running', runStatus };
    }
    if (runStatus !== 'FINISHED') {
      const detail = run.result?.trim() || `status ${runStatus || 'unknown'}`;
      return {
        status: 'failed',
        error: new AiImageGenerationError(
          'image_run_failed',
          `Cursor run ended (${detail})`
        ),
      };
    }

    const items = await listCursorArtifacts(job.agentId);
    const paths = pickBrandImageArtifactPaths(items, job.fileStem, job.kind);
    if (!paths.length) {
      return {
        status: 'failed',
        error: new AiImageGenerationError(
          'image_run_failed',
          'No brand image files found in Cursor artifacts'
        ),
      };
    }

    const images: string[] = [];
    for (const path of paths.slice(0, 3)) {
      const bytes = await downloadCursorArtifactBytes(job.agentId, path);
      images.push(bytesToDataUrl(bytes, mimeForPath(path)));
    }
    return { status: 'done', images };
  } catch (err) {
    return {
      status: 'failed',
      error: classifyImageThrownError(err),
    };
  }
}

export function mergeJobIntoState(
  state: OnboardingState,
  job: OnboardingBrandImageCursorJob
): OnboardingState {
  return {
    ...state,
    brandImageCursorJob: job,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: job.startedAt,
    imageGenerationError: undefined,
    imageGenerationFallback: false,
  };
}

export function stateAfterBrandImages(
  state: OnboardingState,
  kind: 'logo' | 'banner',
  images: string[]
): OnboardingState {
  const base = {
    ...state,
    brandImageCursorJob: undefined,
    pendingImageGeneration: undefined,
    brandImageGenerationStartedAt: undefined,
    imageGenerationFallback: false,
    imageGenerationError: undefined,
  };
  if (kind === 'logo') {
    return {
      ...base,
      generatedLogoCandidates: images,
      brandingStep: 'logo_pick',
    };
  }
  return {
    ...base,
    generatedBannerCandidates: images,
    brandingStep: 'banner_pick',
  };
}

/** Stable id for logging without secrets. */
export function brandImageJobLogId(job: OnboardingBrandImageCursorJob): string {
  return createHash('sha256')
    .update(`${job.agentId}:${job.runId}`)
    .digest('hex')
    .slice(0, 12);
}