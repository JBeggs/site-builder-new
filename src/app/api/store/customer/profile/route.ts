import { NextResponse } from 'next/server';
import { getCustomerProfile, patchCustomerProfile } from '@/lib/server/customer-profile-api';
import { BackendApiError } from '@/lib/server/backend-api-error';

function tokenFrom(request: Request) {
  const auth = request.headers.get('authorization') || '';
  return auth.replace(/^Bearer\s+/i, '').trim();
}

export async function GET(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const profile = await getCustomerProfile(accessToken);
    return NextResponse.json({ profile });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Profile load failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const profile = await patchCustomerProfile(accessToken, body);
    return NextResponse.json({ profile });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Profile update failed' }, { status: 500 });
  }
}