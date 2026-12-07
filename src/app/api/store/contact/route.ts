import { NextResponse } from 'next/server';
import { submitContactLead } from '@/lib/server/store-commerce';
import { sendLeadNotificationEmail } from '@/lib/server/resend-notify';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { payload?: Record<string, string> };
    const payload = body.payload || {};
    const result = await submitContactLead(payload);
    await sendLeadNotificationEmail(payload).catch(() => undefined);
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Contact failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}