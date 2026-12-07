import { NextResponse } from 'next/server';
import {
  createCustomerAddress,
  listCustomerAddresses,
} from '@/lib/server/customer-profile-api';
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
    const addresses = await listCustomerAddresses(accessToken);
    return NextResponse.json({ addresses });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Addresses load failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const address = await createCustomerAddress(accessToken, body);
    return NextResponse.json({ address }, { status: 201 });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Address save failed' }, { status: 500 });
  }
}