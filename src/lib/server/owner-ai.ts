import { aiConfigured, chatCompletion } from './ai-client';
import { ownerChangeSetSchema, type OwnerChangeSet } from './owner-change-schema';
import type { SiteConfig } from '@/lib/site-config';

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
}): Promise<{ reply: string; changeSet: OwnerChangeSet | null }> {
  const scripted = scriptedOwnerChange(params.message);
  if (scripted) {
    return {
      reply: `Proposed: ${scripted.summary}. Review below and click Apply or Cancel.`,
      changeSet: ownerChangeSetSchema.parse(scripted),
    };
  }

  if (!aiConfigured()) {
    return {
      reply:
        'No AI key configured. Try commands like: "Set brand colour to #2563EB", "Update about: We are a bakery", "Add product: Croissant, Buttery pastry, 35", or "Add blog post: Welcome: Hello world".',
      changeSet: null,
    };
  }

  const system = `You are a site editor for a small business storefront. The owner writes in ${params.language}; reply in that language. All stored site fields MUST be English (translate). Return JSON only:
{"reply":"string in owner language","changeSet":null or object matching schema with English text for siteConfig/company/products/articles.}
Current site-config: ${JSON.stringify(params.config)}`;

  const { content } = await chatCompletion({
    system,
    messages: [
      ...params.history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: params.message },
    ],
    jsonMode: true,
  });

  const parsed = JSON.parse(content) as { reply?: string; changeSet?: unknown };
  const changeSet = parsed.changeSet
    ? ownerChangeSetSchema.parse(parsed.changeSet)
    : null;
  return {
    reply: parsed.reply || 'Here is a suggested update.',
    changeSet,
  };
}