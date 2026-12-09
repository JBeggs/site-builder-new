import type { SiteConfig } from '@/lib/site-config';

export const DEFAULT_ANNOUNCEMENT_TEXT =
  'Order for delivery or on WhatsApp — browse the shop and reach out anytime.';

export function homeHeroDefaultHeading(config: Pick<SiteConfig, 'name'>): string {
  const name = config.name.trim();
  return name ? `Discover what makes ${name} worth your time` : 'Welcome to our shop';
}

export function homeHeroDefaultSubline(
  config: Pick<SiteConfig, 'name' | 'tagline' | 'description'>
): string {
  if (config.tagline?.trim()) return config.tagline.trim();
  const blurb = config.description?.trim();
  if (blurb && blurb.length > 20) {
    return blurb.length > 180 ? `${blurb.slice(0, 177)}…` : blurb;
  }
  return 'Curated products, straightforward ordering, and friendly support when you need it.';
}

export function shopHeroDefaultSubline(config: Pick<SiteConfig, 'name'>): string {
  return `Browse the full ${config.name} catalog — add to cart or send an enquiry in a few taps.`;
}

export function contactHeroDefaultSubline(config: Pick<SiteConfig, 'name'>): string {
  return `Questions about an order or a product? ${config.name} is happy to help.`;
}

export function defaultDescriptionForStorefrontPage(
  config: SiteConfig,
  pageId: 'home' | 'shop' | 'about' | 'contact' | 'faq' | 'shipping' | 'returns' | 'privacy' | 'terms' | 'blog'
): string {
  switch (pageId) {
    case 'home':
      return homeHeroDefaultSubline(config);
    case 'shop':
      return shopHeroDefaultSubline(config);
    case 'contact':
      return contactHeroDefaultSubline(config);
    case 'about':
      return (
        config.pageContent?.about?.intro?.trim() ||
        config.about?.slice(0, 160)?.trim() ||
        `Learn more about ${config.name}.`
      );
    default:
      return `${config.name}`;
  }
}