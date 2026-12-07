import { NextResponse } from 'next/server';
import { subscribeNewsletter } from '@/lib/server/newsletter';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { featureConsentAccepted } from '@/lib/commerce/feature-consent';

export async function POST(request: Request) {
  try {
    const config = await loadSiteConfigFromDisk();
    if (!config || !featureConsentAccepted(config, 'newsletter_signup')) {
      return NextResponse.json({ error: 'Newsletter sign-up is not enabled on this site' }, { status: 403 });
    }
    const body = (await request.json()) as { email?: string; name?: string };
    if (!body.email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    await subscribeNewsletter({ email: body.email, name: body.name });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Subscribe failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}