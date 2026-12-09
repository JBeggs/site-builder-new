import { NextResponse } from 'next/server';
import { StorefrontSignInError, storefrontSignIn } from '@/lib/server/storefront-sign-in';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email?.trim() || !body.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const result = await storefrontSignIn({
      email: body.email.trim(),
      password: body.password,
    });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof StorefrontSignInError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : 'Login failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}