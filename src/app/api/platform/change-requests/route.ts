import { NextResponse } from 'next/server';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  assertPlatformAdmin,
  cursorApiConfigured,
  platformAdminConfigured,
} from '@/lib/server/platform-admin-auth';
import { rateLimitPlatformAdmin } from '@/lib/server/platform-rate-limit';
import {
  createPlatformChangeRequest,
  listPlatformChangeRequests,
  updatePlatformChangeRequest,
  type PlatformChangeRequest,
} from '@/lib/server/platform-change-request-store';
import {
  createCursorCloudAgent,
  fetchCursorAgentStatus,
} from '@/lib/server/cursor-cloud-agents';

export const maxDuration = 60;

async function refreshStatuses(rows: PlatformChangeRequest[]): Promise<PlatformChangeRequest[]> {
  if (!cursorApiConfigured()) return rows;
  const out: PlatformChangeRequest[] = [];
  for (const row of rows) {
    if (!row.agentId || row.status === 'failed' || row.status === 'completed') {
      out.push(row);
      continue;
    }
    const live = await fetchCursorAgentStatus(row.agentId);
    if (live.status || live.prUrl) {
      const updated = await updatePlatformChangeRequest(row.id, {
        status: live.status || row.status,
        prUrl: live.prUrl || row.prUrl,
      });
      out.push(updated || row);
    } else {
      out.push(row);
    }
  }
  return out;
}

export async function GET(request: Request) {
  try {
    assertPlatformAdmin(request);
    const rows = await listPlatformChangeRequests();
    const refreshed = await refreshStatuses(rows);
    return NextResponse.json({
      configured: platformAdminConfigured(),
      cursorApiConfigured: cursorApiConfigured(),
      requests: refreshed,
    });
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to list requests' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    assertPlatformAdmin(request);
    rateLimitPlatformAdmin(request, 10);
    if (!cursorApiConfigured()) {
      return NextResponse.json(
        { error: 'CURSOR_API_KEY is not configured on this deployment.' },
        { status: 503 }
      );
    }
    const body = (await request.json()) as {
      prompt?: string;
      repo?: PlatformChangeRequest['repo'];
    };
    const prompt = body.prompt?.trim();
    if (!prompt || prompt.length < 12) {
      return NextResponse.json({ error: 'Describe the change (at least 12 characters).' }, { status: 400 });
    }
    if (prompt.length > 8000) {
      return NextResponse.json({ error: 'Prompt is too long.' }, { status: 400 });
    }
    const repo = body.repo === 'site-builder-new' ? 'site-builder-new' : 'site-builder-testing';

    const row = await createPlatformChangeRequest({ prompt, repo });
    try {
      const launched = await createCursorCloudAgent({
        prompt,
        repoUrl: row.repoUrl,
        startingRef: 'main',
      });
      const updated = await updatePlatformChangeRequest(row.id, {
        status: launched.status || 'running',
        agentId: launched.agentId,
        agentUrl: launched.agentUrl,
        prUrl: launched.prUrl,
        modelUsed: launched.modelUsed,
      });
      return NextResponse.json({ request: updated });
    } catch (launchErr) {
      const message = launchErr instanceof Error ? launchErr.message : 'Launch failed';
      await updatePlatformChangeRequest(row.id, { status: 'failed', error: message });
      return NextResponse.json({ error: message }, { status: 502 });
    }
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message.includes('Rate limit')) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    return NextResponse.json({ error: 'Failed to create request' }, { status: 500 });
  }
}