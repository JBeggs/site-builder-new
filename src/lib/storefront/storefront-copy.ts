import type { SiteConfig } from '@/lib/site-config';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { ONLINE_ONLY_ADDRESS_LINE } from '@/lib/onboarding/onboarding-address';

export function defaultAnnouncementText(config: Pick<SiteConfig, 'preferredLanguage'>): string {
  return sfString(storefrontLang(config as SiteConfig), 'defaultAnnouncementText');
}

export function homeHeroDefaultHeading(
  config: Pick<SiteConfig, 'name' | 'preferredLanguage'>
): string {
  const lang = storefrontLang(config as SiteConfig);
  const name = config.name.trim();
  return name
    ? sfString(lang, 'homeHeroDefaultHeading', { name })
    : sfString(lang, 'homeHeroDefaultHeadingNoName');
}

export function homeHeroDefaultSubline(
  config: Pick<SiteConfig, 'name' | 'tagline' | 'description' | 'preferredLanguage'>
): string {
  if (config.tagline?.trim()) return config.tagline.trim();
  const blurb = config.description?.trim();
  if (blurb && blurb.length > 20) {
    return blurb.length > 180 ? `${blurb.slice(0, 177)}…` : blurb;
  }
  return sfString(storefrontLang(config as SiteConfig), 'homeHeroDefaultSubline');
}

export function shopHeroDefaultSubline(config: Pick<SiteConfig, 'name' | 'preferredLanguage'>): string {
  return sfString(storefrontLang(config as SiteConfig), 'shopHeroDefaultSubline', {
    name: config.name,
  });
}

export function contactHeroDefaultSubline(
  config: Pick<SiteConfig, 'name' | 'preferredLanguage'>
): string {
  return sfString(storefrontLang(config as SiteConfig), 'contactHeroDefaultSubline', {
    name: config.name,
  });
}

export function footerDescriptionForSite(
  config: Pick<SiteConfig, 'name' | 'description' | 'pageContent' | 'preferredLanguage'>
): string {
  const lang = storefrontLang(config as SiteConfig);
  const intro = config.pageContent?.about?.intro?.trim();
  if (intro && intro.length > 16) {
    return intro.length > 180 ? `${intro.slice(0, 177)}…` : intro;
  }
  const desc = config.description?.trim();
  if (desc) return desc.length > 180 ? `${desc.slice(0, 177)}…` : desc;
  return sfString(lang, 'learnMoreAbout', { name: config.name });
}

export function footerAddressLineForSite(
  config: Pick<SiteConfig, 'contact' | 'preferredLanguage'>
): string | undefined {
  const raw = config.contact?.addressLine?.trim();
  if (!raw) return undefined;
  const lang = storefrontLang(config as SiteConfig);
  if (raw === ONLINE_ONLY_ADDRESS_LINE) {
    return localizeOnboardingOption(ONLINE_ONLY_ADDRESS_LINE, lang);
  }
  return localizeOnboardingOption(raw, lang) || raw;
}

export function defaultDescriptionForStorefrontPage(
  config: SiteConfig,
  pageId: 'home' | 'shop' | 'about' | 'contact' | 'faq' | 'shipping' | 'returns' | 'privacy' | 'terms' | 'blog'
): string {
  const lang = storefrontLang(config);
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
        sfString(lang, 'learnMoreAbout', { name: config.name })
      );
    default:
      return `${config.name}`;
  }
}