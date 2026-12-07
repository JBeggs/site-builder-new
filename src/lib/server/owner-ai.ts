import { aiConfigured, chatCompletion } from './ai-client';
import { ownerChangeSetSchema, type OwnerChangeSet } from './owner-change-schema';
import type { SiteConfig } from '@/lib/site-config';
import { OWNER_OPTIONS_HINT, OWNER_QUICK_ACTIONS, OWNER_NO_AI_HINT } from '@/lib/owner/owner-editor-options';

function scriptedOwnerChange(message: string): OwnerChangeSet | null {
  const lower = message.toLowerCase();
  const hex = message.match(/#[0-9A-Fa-f]{6}/);
  if (hex && /(color|colour|brand)/i.test(message)) {
    return {
      summary: `Set brand colour to ${hex[0]}`,
      siteConfig: { brandColor: hex[0] },
    };
  }
  if (/about/i.test(lower)) {
    const m = message.match(/about[:\s]+(.+)/i);
    if (m) return { summary: 'Update about page', siteConfig: { about: m[1].trim() } };
  }
  if (/layout\s+(modern|classic|minimal|bold)/i.test(message)) {
    const layout = message.match(/layout\s+(modern|classic|minimal|bold)/i)?.[1] as OwnerChangeSet['siteConfig'] extends infer S
      ? S extends { layout?: infer L }
        ? L
        : never
      : never;
    return { summary: `Switch layout to ${layout}`, siteConfig: { layout } };
  }
  const productMatch = message.match(/add product[:\s]+([^,]+),?\s*(.+?),\s*R?(\d+(?:\.\d{2})?)/i);
  if (productMatch) {
    return {
      summary: `Add product ${productMatch[1].trim()}`,
      products: [
        {
          action: 'create',
          name: productMatch[1].trim(),
          description: productMatch[2].trim(),
          price: productMatch[3],
        },
      ],
    };
  }
  const postMatch = message.match(/add (?:blog )?post[:\s]+([^:]+):\s*(.+)/i);
  if (postMatch) {
    return {
      summary: `Add blog post ${postMatch[1].trim()}`,
      articles: [
        {
          action: 'create',
          title: postMatch[1].trim(),
          content: `<p>${postMatch[2].trim()}</p>`,
          excerpt: postMatch[2].trim().slice(0, 200),
          status: 'published',
        },
      ],
    };
  }
  return null;
}

export async function proposeOwnerChanges(params: {
  message: string;
  language: string;
  config: SiteConfig;
  history: { role: 'user' | 'assistant'; content: string }[];
  onBeforeGemini?: () => Promise<{ consumptionId: string; backendCommitted?: boolean }>;
  onGeminiFailed?: (consumptionId: string, backendCommitted?: boolean) => Promise<void>;
}): Promise<{
  reply: string;
  changeSet: OwnerChangeSet | null;
  hint: string;
  quickReplies: { label: string; description?: string; message: string }[];
  metered: boolean;
}> {
  const quickReplies = OWNER_QUICK_ACTIONS.map((a) => ({
    label: a.label,
    description: a.description,
    message: a.message,
  }));

  const scripted = scriptedOwnerChange(params.message);
  if (scripted) {
    return {
      reply: `Proposed: ${scripted.summary}. Review below and click Apply or Cancel.\n\n${OWNER_OPTIONS_HINT}`,
      changeSet: ownerChangeSetSchema.parse(scripted),
      hint: OWNER_OPTIONS_HINT,
      quickReplies,
      metered: false,
    };
  }

  if (!aiConfigured()) {
    const list = OWNER_QUICK_ACTIONS.map((a) => `• ${a.label}: ${a.description}`).join('\n');
    return {
      reply: `${OWNER_NO_AI_HINT}\n\n${OWNER_OPTIONS_HINT}\n${list}`,
      changeSet: null,
      hint: OWNER_OPTIONS_HINT,
      quickReplies,
      metered: false,
    };
  }

  const actionList = OWNER_QUICK_ACTIONS.map((a) => `• ${a.label} — ${a.description}`).join('\n');
  const system = `You are a site editor for a small business storefront. The owner writes in ${params.language}; reply in that language. All stored site fields MUST be English (translate). Always list what the owner can do next (colours, layout modern/classic/minimal/bold, about, hero, products, blog posts). Include "${OWNER_OPTIONS_HINT}" in replies. Available actions:\n${actionList}\nReturn JSON only:
{"reply":"string in owner language","changeSet":null or object matching schema with English text for siteConfig/company/products/articles.}
Current site-config: ${JSON.stringify(params.config)}`;

  let consumptionId: string | undefined;
  let backendCommitted: boolean | undefined;
  if (params.onBeforeGemini) {
    const reserved = await params.onBeforeGemini();
    consumptionId = reserved.consumptionId;
    backendCommitted = reserved.backendCommitted;
  }
  let content: string;
  try {
    const result = await chatCompletion({
      system,
      messages: [
        ...params.history.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: params.message },
      ],
      jsonMode: true,
    });
    content = result.content;
  } catch (err) {
    if (consumptionId && params.onGeminiFailed) {
      await params.onGeminiFailed(consumptionId, backendCommitted);
    }
    throw err;
  }

  const parsed = JSON.parse(content || '{}') as { reply?: string; changeSet?: unknown };
  const changeSet = parsed.changeSet
    ? ownerChangeSetSchema.parse(parsed.changeSet)
    : null;
  const reply = parsed.reply || 'Here is a suggested update.';
  return {
    reply: reply.includes('What can I do here') ? reply : `${reply}\n\n${OWNER_OPTIONS_HINT}`,
    changeSet,
    hint: OWNER_OPTIONS_HINT,
    quickReplies,
    metered: true,
  };
}