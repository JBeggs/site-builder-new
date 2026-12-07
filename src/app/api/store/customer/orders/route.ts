import { NextResponse } from 'next/server';
import { fetchCustomerOrders } from '@/lib/server/customer-store-auth';

export async function GET(request: Request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const orders = await fetchCustomerOrders(token);
    return NextResponse.json({ orders });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Failed to load orders' },
      { status: 500 }
    );
  }
}