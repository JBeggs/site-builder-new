import { PublishAuthError } from './publish-auth';

export function platformAdminConfigured(): boolean {
  return Boolean(process.env.PLATFORM_ADMIN_SECRET?.trim());
}

export function cursorApiConfigured(): boolean {
  return Boolean(process.env.CURSOR_API_KEY?.trim());
}

export function assertPlatformAdmin(request: Request): void {
  const secret = process.env.PLATFORM_ADMIN_SECRET;
  if (!secret) {
    throw new PublishAuthError('Platform admin is not configured', 503);
  }
  const auth = request.headers.get('authorization');
  const header = request.headers.get('x-platform-admin-secret');
  const token = auth?.startsWith('Bearer ') ? auth.slice(7) : header;
  if (!token || token !== secret) {
    throw new PublishAuthError('Platform admin authentication required', 401);
  }
}