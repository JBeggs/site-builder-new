import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import {
  getSiteResetTask,
  isSiteResetApproved,
  isSiteResetPending,
} from '@/lib/server/site-reset-tasks';
import { executeApprovedSiteReset } from '@/lib/server/execute-site-reset';

export async function GET(request: Request) {
  try {
    const configured = Boolean(await loadSiteConfigFromDisk());
    if (!configured) {
      return NextResponse.json({ phase: 'not_launched' });
    }

    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Owner authentication required' }, { status: 401 });
    }

    const task = await getSiteResetTask(owner.accessToken, owner.companyId);

    if (!task) {
      return NextResponse.json({ phase: 'none' });
    }

    if (isSiteResetPending(task)) {
      return NextResponse.json({
        phase: 'pending',
        taskId: task.id,
        message:
          "Reset requested — we'll confirm payment and reset your site.",
      });
    }

    if (isSiteResetApproved(task)) {
      const outcome = await executeApprovedSiteReset({
        accessToken: owner.accessToken,
        companyId: owner.companyId,
        task,
      });
      if (outcome === 'executed' || outcome === 'already_done') {
        return NextResponse.json({
          phase: 'complete',
          taskId: task.id,
          message: 'Reset complete — starting fresh setup.',
          redirectTo: '/',
        });
      }
    }

    if (task.metadata.reset_applied || task.status === 'done') {
      return NextResponse.json({
        phase: 'complete',
        taskId: task.id,
        message: 'Reset complete — starting fresh setup.',
        redirectTo: '/',
      });
    }

    return NextResponse.json({
      phase: 'pending',
      taskId: task.id,
      message:
        "Reset requested — we'll confirm payment and reset your site.",
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Reset status unavailable' }, { status: 500 });
  }
}