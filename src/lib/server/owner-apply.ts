import { loadBakedSiteConfigFromDisk } from './load-site-config';
import { commitSiteConfigToRepo } from './site-publish';
import {
  serverCreateArticle,
  serverCreateProduct,
  serverGetCompany,
  serverListNewsCategories,
  serverPatchCompany,
  serverPatchProduct,
} from './backend-server';
import { ensureShopCategory } from './onboarding-auth';
import type { OwnerChangeSet } from './owner-change-schema';
import type { OnboardingState } from '@/lib/onboarding/types';

export async function applyOwnerChangeSet(params: {
  changeSet: OwnerChangeSet;
  accessToken: string;
  companyId: string;
}): Promise<{ configVersion: number; commitSha: string }> {
  const existing = await loadBakedSiteConfigFromDisk();
  if (!existing) throw new Error('Site is not configured');

  let company = await serverGetCompany(params.accessToken, params.companyId);

  if (params.changeSet.company) {
    await serverPatchCompany(params.accessToken, params.companyId, params.changeSet.company);
    company = await serverGetCompany(params.accessToken, params.companyId);
  }

  const categoryId = await ensureShopCategory(
    params.accessToken,
    params.companyId,
    existing.categoryId,
    existing.preferredLanguage
  );

  const productRefs = [...existing.productRefs];
  const creates = (params.changeSet.products || []).filter((p) => p.action === 'create');
  if (creates.length > 0) {
    const { billingPlanIdForOwnerCatalog, ownerProductCount } = await import(
      './product-limit-context'
    );
    const { throwIfCannotAddProducts } = await import('@/lib/commerce/product-limits');
    const planId = await billingPlanIdForOwnerCatalog();
    const count = await ownerProductCount(params.accessToken, params.companyId);
    throwIfCannotAddProducts(planId, count, creates.length);
  }
  for (const p of params.changeSet.products || []) {
    if (p.action === 'create') {
      const created = await serverCreateProduct(params.accessToken, params.companyId, {
        name: p.name,
        description: p.description,
        price: p.price,
        image: p.imageUrl || 'https://placehold.co/800x800/png?text=Product',
        category: categoryId,
      });
      productRefs.push({ id: created.id, slug: created.slug });
    } else if (p.action === 'update' && p.id) {
      await serverPatchProduct(params.accessToken, params.companyId, p.id, {
        name: p.name,
        description: p.description,
        price: p.price,
      });
    }
  }

  let newsCategoryId: string | undefined;
  const newsCats = await serverListNewsCategories(params.accessToken, params.companyId);
  if (newsCats[0]?.id) newsCategoryId = newsCats[0].id;

  for (const article of params.changeSet.articles || []) {
    if (article.action === 'create') {
      await serverCreateArticle(params.accessToken, params.companyId, {
        title: article.title,
        content: article.content,
        excerpt: article.excerpt || article.content.replace(/<[^>]+>/g, '').slice(0, 200),
        status: article.status,
        category_id: newsCategoryId,
      });
    }
  }

  const sc = params.changeSet.siteConfig || {};
  const publish = await commitSiteConfigToRepo({
    state: {
      phase: 'complete',
      products: [],
      layout: sc.layout || existing.layout,
      brandColor: sc.brandColor || existing.brandColor,
      companyName: params.changeSet.company?.name || existing.name,
      logoDataUrl: sc.logoDataUrl,
      aboutContent: sc.about ?? existing.about,
      tagline: sc.heroSubtitle ?? sc.tagline ?? existing.tagline,
      description: sc.heroTitle || existing.description,
      chatLanguage: existing.preferredLanguage,
    } as OnboardingState,
    accessToken: params.accessToken,
    companyId: params.companyId,
    company: {
      ...company,
      name: params.changeSet.company?.name || company.name,
      description:
        params.changeSet.company?.description ||
        sc.heroTitle ||
        company.description ||
        company.name,
      brand_color: sc.brandColor || company.brand_color,
    },
    categoryId,
    productRefs,
    preferredLanguage: existing.preferredLanguage,
    preferredLanguageLabel: existing.preferredLanguageLabel,
  });

  return { configVersion: publish.configVersion, commitSha: publish.commitSha };
}