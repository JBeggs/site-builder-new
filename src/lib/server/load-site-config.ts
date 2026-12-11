import { readFile } from 'fs/promises';
import path from 'path';
import type { SiteConfig } from '@/lib/site-config';
import { parseSiteConfig } from '@/lib/site-config-schema';
import { mergeOwnerOverlayIntoSiteConfig } from '@/lib/site-config-owner-overlay';
import { loadOwnerOverlayFromBackend } from './backend-site-settings';

function siteConfigPathOnDisk(): string {
  const override = process.env.SITE_CONFIG_PATH?.trim();
  if (override) {
    return path.isAbsolute(override) ? override : path.join(process.cwd(), override);
  }
  return path.join(process.cwd(), 'site-config.json');
}

/** Baked tenant config committed at publish (read-only on Vercel). */
export async function loadBakedSiteConfigFromDisk(): Promise<SiteConfig | null> {
  try {
    const raw = await readFile(siteConfigPathOnDisk(), 'utf8');
    const json = JSON.parse(raw) as { configured?: boolean };
    if (!json.configured) return null;
    return parseSiteConfig(json);
  } catch {
    return null;
  }
}

/** Baked site-config.json overlaid with owner settings from backend `SiteSetting`. */
export async function loadSiteConfigFromDisk(): Promise<SiteConfig | null> {
  const base = await loadBakedSiteConfigFromDisk();
  if (!base) return null;
  const overlay = await loadOwnerOverlayFromBackend(base.companyId);
  return mergeOwnerOverlayIntoSiteConfig(base, overlay);
}

export async function readRawSiteConfigJson(): Promise<Record<string, unknown> | null> {
  try {
    const raw = await readFile(siteConfigPathOnDisk(), 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}