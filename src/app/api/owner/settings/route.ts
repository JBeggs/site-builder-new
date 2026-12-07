import { NextResponse } from 'next/server';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { parseSiteConfig } from '@/lib/site-config-schema';

const CONFIG_PATH = path.join(process.cwd(), 'site-config.json');

export async function GET() {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    const config = parseSiteConfig(JSON.parse(raw));
    return NextResponse.json({
      commerce: config.commerce,
      seo: config.seo,
      analytics: config.analytics,
      integrations: config.integrations,
    });
  } catch {
    return NextResponse.json({ error: 'Config not found' }, { status: 404 });
  }
}

export async function PATCH(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = (await request.json()) as {
    commerce?: Record<string, unknown>;
    seo?: Record<string, unknown>;
    analytics?: Record<string, unknown>;
    integrations?: Record<string, unknown>;
  };
  try {
    const raw = await readFile(CONFIG_PATH, 'utf8');
    const json = JSON.parse(raw) as Record<string, unknown>;
    if (body.commerce) json.commerce = { ...(json.commerce as object), ...body.commerce };
    if (body.seo) json.seo = { ...(json.seo as object), ...body.seo };
    if (body.analytics) json.analytics = { ...(json.analytics as object), ...body.analytics };
    if (body.integrations)
      json.integrations = { ...(json.integrations as object), ...body.integrations };
    json.version = Date.now();
    parseSiteConfig(json);
    await writeFile(CONFIG_PATH, JSON.stringify(json, null, 2) + '\n', 'utf8');
    return NextResponse.json({ ok: true, version: json.version });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Save failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}