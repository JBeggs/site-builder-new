import { NextResponse } from 'next/server';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { validateImageUploadFromRequest } from '@/lib/server/validate-image-upload';

const PATH = '/api/test/e2e/product-image-upload';

export async function POST(request: Request) {
  if (!mockApiEnabled() || process.env.E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const form = await request.formData();
  const file = form.get('file');
  const checked = validateImageUploadFromRequest(file);
  if (!checked.ok) {
    const code = checked.status === 413 ? 'FILE_TOO_LARGE' : 'INVALID_IMAGE_FORMAT';
    return NextResponse.json(
      {
        success: false,
        error: { code, message: checked.error },
        debugError: checked.debugError,
        showDebugErrors: checked.showDebugErrors,
      },
      { status: checked.status }
    );
  }
  const id = `e2e-mock-img-${Date.now()}`;
  const url = `https://placehold.co/600x600/png?text=${encodeURIComponent(checked.fileName.slice(0, 12))}`;
  return NextResponse.json({ id, url, thumbnail_url: url });
}