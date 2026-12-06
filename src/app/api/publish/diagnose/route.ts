import { NextResponse } from 'next/server';
import { assertCanPublish, PublishAuthError } from '@/lib/server/publish-auth';
import { runVercelDiagnose } from '@/lib/server/vercel';
import { fullRepoSlug } from '@/lib/server/github';
import { VercelPublishError } from '@/lib/server/vercel-errors';

const GITHUB_OWNER = () => process.env.GITHUB_OWNER || 'JBeggs';

export async function GET(request: Request) {
  try {
    await assertCanPublish(request);
    const url = new URL(request.url);
    const repoName =
      url.searchParams.get('repoName')?.trim() ||
      url.searchParams.get('githubRepoName')?.trim();

    if (!repoName) {
      return NextResponse.json(
        { error: 'repoName query parameter is required' },
        { status: 400 }
      );
    }

    const companyRepoFullName = fullRepoSlug(GITHUB_OWNER(), repoName);
    const report = await runVercelDiagnose({ companyRepoFullName });

    return NextResponse.json({ success: true, data: report });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof VercelPublishError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Diagnose failed' },
      { status: 500 }
    );
  }
}