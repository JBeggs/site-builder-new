import { NextResponse } from 'next/server';
import { deleteCustomerAddress, updateCustomerAddress } from '@/lib/server/customer-profile-api';
import { BackendApiError } from '@/lib/server/backend-api-error';

function tokenFrom(request: Request) {
  const auth = request.headers.get('authorization') || '';
  return auth.replace(/^Bearer\s+/i, '').trim();
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const body = await request.json();
    const address = await updateCustomerAddress(accessToken, id, body);
    return NextResponse.json({ address });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Address update failed' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const accessToken = tokenFrom(request);
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    await deleteCustomerAddress(accessToken, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof BackendApiError) {
      return NextResponse.json({ error: e.userMessage, code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: 'Address delete failed' }, { status: 500 });
  }
}