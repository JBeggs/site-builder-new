import { NextResponse } from 'next/server';
import { customerLogin } from '@/lib/server/customer-store-auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    const session = await customerLogin({ email: body.email, password: body.password });
    return NextResponse.json(session);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Login failed' },
      { status: 401 }
    );
  }
}