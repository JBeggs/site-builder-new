import { NextResponse } from 'next/server';
import { chatCompletion, aiConfigured } from '@/lib/server/ai-client';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';
import {
  aiAllowanceResponse,
  isAiAllowanceError,
  ownerAiAuth,
  refundReservedAiEdit,
  reserveOwnerAiEdit,
} from '@/lib/server/ai-usage-guard';
import {
  defaultDescriptionForPage,
  defaultTitleForPage,
  type OwnerSeoPageId,
} from '@/lib/seo/page-seo';

const PAGE_LABELS: Record<string, string> = {
  home: 'Home page',
  shop: 'Shop / products listing',
  about: 'About page',
  contact: 'Contact page',
  faq: 'FAQ page',
  shipping: 'Shipping information',
  returns: 'Returns policy',
  privacy: 'Privacy policy',
  terms: 'Terms of service',
  blog: 'Blog / articles',
};

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const config = await loadSiteConfigFromDisk();
    if (!config) return NextResponse.json({ error: 'Site not configured' }, { status: 400 });
    if (!featureConsentAccepted(config, 'ai_assisted_edits')) {
      return NextResponse.json(
        { error: 'Turn on AI-assisted edits under Settings → Feature choices first.' },
        { status: 403 }
      );
    }
    if (!aiConfigured()) {
      return NextResponse.json(
        { error: 'AI suggestions are not configured on this server (missing AI_API_KEY).' },
        { status: 503 }
      );
    }
    const body = (await request.json()) as { pageId: OwnerSeoPageId };
    if (!body.pageId || body.pageId === 'defaults') {
      return NextResponse.json({ error: 'pageId required' }, { status: 400 });
    }
    const label = PAGE_LABELS[body.pageId] || body.pageId;
    const auth = ownerAiAuth(owner);
    const { consumptionId, backendCommitted = false } = await reserveOwnerAiEdit(
      auth,
      'owner_seo_suggest'
    );
    try {
      const { content } = await chatCompletion({
        jsonMode: true,
        system:
          'You write concise SEO titles and meta descriptions for small business storefronts in South Africa. Return JSON only: {"title":"...","metaDescription":"..."}. Title max 60 chars, description max 155 chars. No hype or false claims.',
        messages: [
          {
            role: 'user',
            content: `Business: ${config.name}. Description: ${config.description || config.tagline || ''}. Page: ${label}. Fallback title: ${defaultTitleForPage(config, body.pageId)}. Fallback description: ${defaultDescriptionForPage(config, body.pageId)}.`,
          },
        ],
      });
      const parsed = JSON.parse(content) as { title?: string; metaDescription?: string };
      if (!parsed.title?.trim() || !parsed.metaDescription?.trim()) {
        throw new Error('AI returned empty SEO fields');
      }
      return NextResponse.json({
        title: parsed.title.trim().slice(0, 70),
        metaDescription: parsed.metaDescription.trim().slice(0, 160),
      });
    } catch (inner) {
      await refundReservedAiEdit(auth.companyId, auth, consumptionId, backendCommitted);
      throw inner;
    }
  } catch (err) {
    if (isAiAllowanceError(err)) return aiAllowanceResponse(err);
    if (err instanceof PublishAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AI suggest failed' },
      { status: 502 }
    );
  }
}