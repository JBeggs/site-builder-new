import { NextResponse } from 'next/server';
import { bearerTokenFromRequest } from '@/lib/server/platform-session';
import { resolveStoreManagementAccess } from '@/lib/server/store-management-access';

export async function GET(request: Request) {
  const token = bearerTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { error: 'Sign in required' },
      { status: 401 }
    );
  }

  try {
    const result = await resolveStoreManagementAccess(token);
    if (result.status === 'unauthorized') {
      return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    }
    return NextResponse.json({
      canManage: result.canManage,
      email: result.email,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Could not verify store access';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}