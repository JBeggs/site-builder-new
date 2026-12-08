export function aiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY);
}

export async function chatCompletion(params: {
  system: string;
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  tools?: unknown[];
  jsonMode?: boolean;
}): Promise<{ content: string; toolCalls?: { name: string; arguments: string }[] }> {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error('AI not configured');
  const baseUrl =
    process.env.AI_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1beta/openai/';
  const model = process.env.AI_MODEL || 'gemini-2.0-flash';

  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'system', content: params.system }, ...params.messages],
  };
  if (params.tools?.length) body.tools = params.tools;
  if (params.jsonMode) body.response_format = { type: 'json_object' };

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as {
    choices?: {
      message?: {
        content?: string | null;
        tool_calls?: { function?: { name?: string; arguments?: string } }[];
      };
    }[];
  };
  const message = data.choices?.[0]?.message;
  return {
    content: message?.content?.trim() || '',
    toolCalls: (message?.tool_calls || [])
      .map((t) => ({
        name: t.function?.name || '',
        arguments: t.function?.arguments || '{}',
      }))
      .filter((t) => t.name),
  };
}