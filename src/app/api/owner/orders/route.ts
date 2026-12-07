import { NextResponse } from 'next/server';
import { listOwnerOrders } from '@/lib/server/store-commerce';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization');
  const companyId = request.headers.get('x-company-id');
  if (!auth || !companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = auth.replace(/^Bearer\s+/i, '');
  try {
    const orders = await listOwnerOrders(token, companyId);
    return NextResponse.json({ orders });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to load orders';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}