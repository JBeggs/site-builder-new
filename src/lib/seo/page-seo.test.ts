import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSiteConfig } from '@/lib/site-config';
import {
  ownerSeoPagesForConfig,
  resolveProductSeo,
  resolveStaticPageSeo,
  sitemapPathsForConfig,
} from './page-seo';
import { buildStorefrontMetadata } from './page-seo';

describe('page seo', () => {
  const base = buildSiteConfig({
    company: { id: 'c', slug: 's', name: 'Bakery Co', email: 'a@b.c' },
    layout: 'modern',
    brandColor: '#2563EB',
    productRefs: [],
    featureConsent: {
      storefront_contact_form: true,
      storefront_faq_page: true,
      storefront_about_page: true,
      storefront_shipping_page: false,
    },
  });

  it('lists enabled owner tabs from feature consent', () => {
    const pages = ownerSeoPagesForConfig(base);
    assert.ok(pages.includes('home'));
    assert.ok(pages.includes('shop'));
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('faq'));
    assert.ok(pages.includes('defaults'));
    assert.ok(!pages.includes('shipping'));
  });

  it('always includes contact and shop in owner SEO when the routes exist in nav', () => {
    const withoutContactForm = buildSiteConfig({
      company: { id: 'c', slug: 's', name: 'Bakery Co', email: 'a@b.c' },
      layout: 'modern',
      brandColor: '#2563EB',
      productRefs: [],
      featureConsent: {
        storefront_contact_form: false,
        storefront_faq_page: false,
        storefront_about_page: false,
      },
    });
    const pages = ownerSeoPagesForConfig(withoutContactForm);
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('shop'));
    assert.ok(!pages.includes('about'));
    assert.ok(!pages.includes('faq'));
    const paths = sitemapPathsForConfig(withoutContactForm);
    assert.ok(paths.includes('/contact'));
    assert.ok(paths.includes('/shop'));
    assert.ok(!paths.includes('/faq'));
  });

  it('includes contact on news sites', () => {
    const news = buildSiteConfig({
      company: { id: 'c', slug: 'news', name: 'Local News', email: 'a@b.c' },
      layout: 'modern',
      brandColor: '#2563EB',
      productRefs: [],
      siteMode: 'news',
    });
    const pages = ownerSeoPagesForConfig(news);
    assert.ok(pages.includes('contact'));
    assert.ok(pages.includes('blog'));
    assert.ok(!pages.includes('shop'));
    assert.ok(sitemapPathsForConfig(news).includes('/contact'));
  });

  it('resolves per-page overlay with legacy home fallback', () => {
    const withOverlay = {
      ...base,
      seo: { siteTitle: 'Legacy title', metaDescription: 'Legacy desc' },
      pageSeo: {
        shop: { title: 'Shop title', metaDescription: 'Shop desc' },
      },
    };
    const home = resolveStaticPageSeo(withOverlay, 'home', '/');
    assert.equal(home.title, 'Legacy title');
    const shop = resolveStaticPageSeo(withOverlay, 'shop', '/shop');
    assert.equal(shop.title, 'Shop title');
  });

  it('applies product title template', () => {
    const seo = resolveProductSeo(
      { ...base, catalogSeo: { productTitleTemplate: '{name} — {business}' } },
      { name: 'Sourdough', description: 'Fresh loaf' }
    );
    assert.equal(seo.title, 'Sourdough — Bakery Co');
  });

  it('builds metadata with canonical and open graph', () => {
    const meta = buildStorefrontMetadata({
      config: base,
      pathname: '/about',
      title: 'About',
      description: 'Our story',
      ogImage: '/images/brand/logo.png',
    });
    assert.equal(meta.alternates?.canonical, 'http://localhost:3000/about');
    assert.ok(meta.openGraph?.images?.length);
  });

  it('omits disabled policy routes from sitemap', () => {
    const paths = sitemapPathsForConfig(base);
    assert.ok(paths.includes('/'));
    assert.ok(paths.includes('/contact'));
    assert.ok(!paths.includes('/shipping'));
  });
});