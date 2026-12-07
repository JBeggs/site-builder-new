import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  getSiteResetTask,
  isSiteResetPending,
  requestSiteResetTask,
} from '@/lib/server/site-reset-tasks';
import { SITE_RESET_FEE_ZAR } from '@/config/site-reset';

export async function POST(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config) {
      return NextResponse.json({ error: 'Site is not launched yet' }, { status: 400 });
    }

    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }

    const existing = await getSiteResetTask(owner.accessToken, owner.companyId);
    if (isSiteResetPending(existing)) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        message:
          "Reset already requested — we'll confirm payment and reset your site.",
      });
    }

    const body = (await request.json()) as { removeProducts?: boolean };
    const githubRepo = process.env.GITHUB_REPO;

    const result = await requestSiteResetTask({
      accessToken: owner.accessToken,
      companyId: owner.companyId,
      removeProducts: Boolean(body.removeProducts),
      companySlug: config.companySlug,
      githubRepo,
    });

    if (!result.ok) {
      return NextResponse.json({ error: 'Could not request reset' }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      created: result.created,
      feeZar: SITE_RESET_FEE_ZAR,
      message:
        "Reset requested — we'll confirm payment and reset your site.",
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Reset request failed' }, { status: 500 });
  }
}