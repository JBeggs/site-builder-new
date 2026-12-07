const CURSOR_API_BASE = 'https://api.cursor.com/v1';

export type CursorAgentCreateResult = {
  agentId: string;
  runId?: string;
  agentUrl?: string;
  prUrl?: string;
  status?: string;
  modelUsed: string;
  modelFallback?: string;
};

function authHeader(apiKey: string): string {
  return `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
}

export async function createCursorCloudAgent(params: {
  prompt: string;
  repoUrl: string;
  startingRef?: string;
}): Promise<CursorAgentCreateResult> {
  const apiKey = process.env.CURSOR_API_KEY;
  if (!apiKey) {
    throw new Error('CURSOR_API_KEY is not configured');
  }

  const modelIds = ['composer-2.5', 'composer-2'];
  let lastError = '';

  for (const modelId of modelIds) {
    const res = await fetch(`${CURSOR_API_BASE}/agents`, {
      method: 'POST',
      headers: {
        Authorization: authHeader(apiKey),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: { text: params.prompt },
        model: { id: modelId },
        repos: [{ url: params.repoUrl, startingRef: params.startingRef || 'main' }],
        autoCreatePR: true,
        workOnCurrentBranch: false,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        agent?: { id?: string; url?: string; status?: string };
        run?: { id?: string };
        pullRequestUrl?: string;
        prUrl?: string;
      };
      const agentId = data.agent?.id || '';
      return {
        agentId,
        runId: data.run?.id,
        agentUrl: data.agent?.url || (agentId ? `https://cursor.com/agents/${agentId}` : undefined),
        prUrl: data.pullRequestUrl || data.prUrl,
        status: data.agent?.status || 'queued',
        modelUsed: modelId,
        modelFallback: modelId !== modelIds[0] ? modelIds[0] : undefined,
      };
    }

    const text = await res.text();
    lastError = text.slice(0, 500);
    if (res.status !== 400 && res.status !== 422) break;
  }

  throw new Error(`Cursor agent create failed: ${lastError || 'unknown error'}`);
}

export async function fetchCursorAgentStatus(agentId: string): Promise<{
  status?: string;
  prUrl?: string;
}> {
  const apiKey = process.env.CURSOR_API_KEY;
  if (!apiKey) return {};
  const res = await fetch(`${CURSOR_API_BASE}/agents/${encodeURIComponent(agentId)}`, {
    headers: { Authorization: authHeader(apiKey) },
  });
  if (!res.ok) return {};
  const data = (await res.json()) as {
    agent?: { status?: string };
    pullRequestUrl?: string;
    prUrl?: string;
  };
  return {
    status: data.agent?.status,
    prUrl: data.pullRequestUrl || data.prUrl,
  };
}