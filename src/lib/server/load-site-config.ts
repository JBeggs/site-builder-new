import { readFile } from 'fs/promises';
import path from 'path';
import type { SiteConfig } from '@/lib/site-config';
import { parseSiteConfig } from '@/lib/site-config-schema';

const CONFIG_PATH = path.join(process.cwd(), 'site-config.json');

export async function loadSiteConfigFromDisk(): Promise<SiteConfig | null> {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    const json = JSON.parse(raw) as { configured?: boolean };
    if (!json.configured) return null;
    return parseSiteConfig(json);
  } catch {
    return null;
  }
}

export async function readRawSiteConfigJson(): Promise<Record<string, unknown> | null> {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}