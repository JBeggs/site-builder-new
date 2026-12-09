import { getFile, upsertFile } from './github';
import { onboardingDraftFilenameForSession } from './onboarding-draft-path';
import type { OnboardingDraftPayload } from '@/lib/onboarding/sanitize-draft';
import { isGithubRepoConfigured } from './github-single-repo';

export const ONBOARDING_DRAFT_GITHUB_BRANCH =
  process.env.ONBOARDING_DRAFT_GITHUB_BRANCH?.trim() || 'onboarding-drafts';

export const ONBOARDING_DRAFT_GITHUB_COMMIT_PREFIX = 'chore: save onboarding draft';

/** Repo-relative path for a session draft on the onboarding-drafts branch. */
export function githubDraftPathForSession(sessionToken: string): string {
  const name = onboardingDraftFilenameForSession(sessionToken);
  return `onboarding-drafts/${name}`;
}

function parseRepoSlug(): { owner: string; repo: string } {
  const slug = process.env.GITHUB_REPO || 'JBeggs/site-builder-new';
  const [owner, repo] = slug.split('/');
  if (!owner || !repo) {
    throw new Error('GITHUB_REPO must be owner/repo');
  }
  return { owner, repo };
}

function decodeGithubContent(file: { content?: string; encoding?: string }): string {
  if (!file.content) return '';
  if (file.encoding === 'base64') {
    return Buffer.from(file.content.replace(/\n/g, ''), 'base64').toString('utf8');
  }
  return file.content;
}

const GITHUB_API = 'https://api.github.com';

function githubHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not configured');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

/** Create onboarding-drafts branch from default branch when missing. */
export async function ensureOnboardingDraftGithubBranch(): Promise<void> {
  if (!isGithubRepoConfigured()) return;
  const { owner, repo } = parseRepoSlug();
  const branch = ONBOARDING_DRAFT_GITHUB_BRANCH;
  const refRes = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/git/ref/heads/${branch}`, {
    headers: githubHeaders(),
  });
  if (refRes.ok) return;

  const metaRes = await fetch(`${GITHUB_API}/repos/${owner}/${repo}`, {
    headers: githubHeaders(),
  });
  if (!metaRes.ok) throw new Error(await metaRes.text());
  const meta = (await metaRes.json()) as { default_branch: string };
  const mainBranch = meta.default_branch || 'main';
  const mainRefRes = await fetch(
    `${GITHUB_API}/repos/${owner}/${repo}/git/ref/heads/${mainBranch}`,
    { headers: githubHeaders() }
  );
  if (!mainRefRes.ok) throw new Error(await mainRefRes.text());
  const mainRef = (await mainRefRes.json()) as { object: { sha: string } };

  const createRes = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    headers: githubHeaders(),
    body: JSON.stringify({
      ref: `refs/heads/${branch}`,
      sha: mainRef.object.sha,
    }),
  });
  if (!createRes.ok) {
    const text = await createRes.text();
    if (createRes.status === 422 && text.includes('Reference already exists')) return;
    throw new Error(`GitHub create ref ${branch}: ${createRes.status} ${text}`);
  }
}

export async function loadOnboardingDraftFromGithub(
  sessionToken: string
): Promise<OnboardingDraftPayload | null> {
  if (!sessionToken?.trim() || !isGithubRepoConfigured()) return null;
  const { owner, repo } = parseRepoSlug();
  const path = githubDraftPathForSession(sessionToken);
  try {
    const file = await getFile(owner, repo, path, ONBOARDING_DRAFT_GITHUB_BRANCH);
    if (!file?.content) return null;
    const raw = decodeGithubContent(file);
    const json = JSON.parse(raw) as OnboardingDraftPayload;
    if (json.version !== 1) return null;
    return json;
  } catch {
    return null;
  }
}

export async function saveOnboardingDraftToGithubBranch(
  sessionToken: string,
  payload: OnboardingDraftPayload
): Promise<boolean> {
  if (!sessionToken?.trim() || !isGithubRepoConfigured()) return false;
  await ensureOnboardingDraftGithubBranch();
  const { owner, repo } = parseRepoSlug();
  const path = githubDraftPathForSession(sessionToken);
  const content = JSON.stringify(payload, null, 2) + '\n';
  await upsertFile(
    owner,
    repo,
    path,
    content,
    `${ONBOARDING_DRAFT_GITHUB_COMMIT_PREFIX} progress`,
    ONBOARDING_DRAFT_GITHUB_BRANCH
  );
  return true;
}