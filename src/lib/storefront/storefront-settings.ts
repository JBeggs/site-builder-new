import type { SiteConfig } from '@/lib/site-config';
import { DEFAULT_ANNOUNCEMENT_TEXT } from '@/lib/storefront/storefront-copy';

export type StorefrontSiteSettings = {
  announcementText?: string;
  contactHours?: string;
  contactResponseNote?: string;
  trustNotes?: string;
};

export function storefrontSettings(config: SiteConfig): StorefrontSiteSettings {
  return config.storefront ?? {};
}

export function announcementTextForSite(config: SiteConfig): string {
  const custom = storefrontSettings(config).announcementText?.trim();
  if (custom) return custom;
  const commerce = config.commerce;
  const collectionOnly =
    Boolean(commerce?.collectionEnabled) && (commerce?.flatRateShippingZar ?? 0) === 0;
  if (collectionOnly) return '';
  return DEFAULT_ANNOUNCEMENT_TEXT;
}

export function trustNotesForSite(config: SiteConfig): string[] {
  const raw = storefrontSettings(config).trustNotes?.trim();
  if (!raw) return [];
  return raw
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}