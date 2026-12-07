import { NextResponse } from 'next/server';
import { mockApiEnabled, mockBackend } from '@/lib/server/mock-backend';

export async function GET() {
  if (mockApiEnabled()) {
    return NextResponse.json(mockBackend.storeAnalyticsStats());
  }
  return NextResponse.json({
    visits7d: null,
    orders7d: null,
    leads7d: null,
    message: 'Connect Google Analytics (NEXT_PUBLIC_GA_ID) for visit stats.',
  });
}