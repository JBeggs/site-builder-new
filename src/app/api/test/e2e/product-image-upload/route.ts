import { NextResponse } from 'next/server';
import { mockApiEnabled } from '@/lib/server/mock-backend';

export async function POST(request: Request) {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const form = await request.formData();
  const file = form.get('file');
  const name =
    file && typeof file === 'object' && 'name' in file && typeof file.name === 'string'
      ? file.name
      : 'upload';
  const id = `e2e-mock-img-${Date.now()}`;
  const url = `https://placehold.co/600x600/png?text=${encodeURIComponent(name.slice(0, 12))}`;
  return NextResponse.json({ id, url, thumbnail_url: url });
}
