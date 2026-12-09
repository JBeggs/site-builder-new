import { NextResponse } from 'next/server';
import type { AiPlanId } from '@/config/ai-allowances';
import { featureConsentWithSiteDefaults } from '@/lib/commerce/feature-consent';
import { productGalleryImageUrls } from '@/lib/products/product-gallery-urls';
import {
  loadOwnerOverlayFromBackend,
  ownerOverlayRouteError,
  saveOwnerOverlayToBackend,
} from '@/lib/server/backend-site-settings';
import { serverListProducts } from '@/lib/server/backend-server';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { loadBakedSiteConfigFromDisk, loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { tryMockOwnerContext } from '@/lib/server/publish-auth';
import type { SiteConfigOwnerOverlay } from '@/lib/site-config-owner-overlay';
import { ownerSeoPagesForConfig, type CatalogSeoDefaults } from '@/lib/seo/page-seo';

export async function GET(request: Request) {
  const config = await loadSiteConfigFromDisk();
  if (!config) return NextResponse.json({ error: 'Config not found' }, { status: 404 });
  const billingPlanId = (config.billingPlanId || 'free') as AiPlanId;
  const siteImages = [
    config.logoUrl,
    config.heroImageUrl,
    config.seo?.ogImageUrl,
    ...Object.values(config.pageSeo || {}).map((p) => p.ogImageUrl),
    ...Object.values(config.productSeo || {}).map((p) => p.ogImage),
  ].filter((u): u is string => Boolean(u?.trim()));

  let products: Array<{
    id: string;
    name: string;
    slug: string;
    imageUrls: string[];
    price: string;
    description: string;
  }> = [];

  try {
    const { owner } = await assertCanMutateSite(request);
    if (owner && config.siteMode !== 'news') {
      const list = await serverListProducts(owner.accessToken, owner.companyId);
      products = list.map((p) => {
        const row = p as {
          id: string;
          name: string;
          slug: string;
          price: string;
          description: string;
          image: string;
          images?: string[];
        };
        return {
          id: row.id,
          name: row.name,
          slug: row.slug,
          price: row.price,
          description: row.description,
          imageUrls: productGalleryImageUrls(row),
        };
      });
    }
  } catch {
    products = [];
  }

  return NextResponse.json({
    pageSeo: config.pageSeo || {},
    catalogSeo: config.catalogSeo || {},
    productSeo: config.productSeo || {},
    enabledPages: ownerSeoPagesForConfig(config),
    siteImages: [...new Set(siteImages)],
    businessName: config.name,
    logoUrl: config.logoUrl,
    siteMode: config.siteMode ?? 'commerce',
    featureConsent: featureConsentWithSiteDefaults(config.featureConsent, {
      billingPlanId,
      siteMode: config.siteMode,
    }),
    perProductFieldsSupported: true,
    products,
  });
}

export async function PATCH(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: {
    pageSeo?: SiteConfigOwnerOverlay['pageSeo'];
    catalogSeo?: CatalogSeoDefaults;
    productSeo?: SiteConfigOwnerOverlay['productSeo'];
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const baked = await loadBakedSiteConfigFromDisk();
    if (!baked) return NextResponse.json({ error: 'Config not found' }, { status: 404 });
    const mock = await tryMockOwnerContext(request);
    const accessToken =
      mock?.accessToken || (auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '');
    const companyId = mock?.companyId || request.headers.get('x-company-id');
    if (!companyId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (companyId !== baked.companyId) {
      return NextResponse.json({ error: 'Company mismatch' }, { status: 403 });
    }
    const previous = (await loadOwnerOverlayFromBackend(companyId, accessToken)) || {};
    const overlay: SiteConfigOwnerOverlay = {
      ...previous,
      ...(body.pageSeo ? { pageSeo: { ...previous.pageSeo, ...body.pageSeo } } : {}),
      ...(body.catalogSeo ? { catalogSeo: { ...previous.catalogSeo, ...body.catalogSeo } } : {}),
      ...(body.productSeo
        ? { productSeo: { ...previous.productSeo, ...body.productSeo } }
        : {}),
    };
    const { version } = await saveOwnerOverlayToBackend({ accessToken, companyId, overlay });
    return NextResponse.json({ ok: true, version });
  } catch (err) {
    const { error, status } = ownerOverlayRouteError(err);
    return NextResponse.json({ error }, { status });
  }
}