import { mockApiEnabled } from './mock-backend';
import { bearerTokenFromRequest } from './platform-session';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/** True when the request bearer token belongs to a Django superuser (`user.is_superuser`). */
export async function requestHasBackendSuperuser(request: Request): Promise<boolean> {
  const accessToken = bearerTokenFromRequest(request);
  if (!accessToken) return false;

  if (mockApiEnabled()) {
    if (accessToken === 'mock-superuser') return true;
    if (request.headers.get('x-test-superuser') === '1') return true;
    return false;
  }

  const res = await fetch(`${API_BASE_URL}/auth/user/`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return false;

  const body = unwrap<{
    is_superuser?: boolean;
    user?: { is_superuser?: boolean };
  }>(await res.json().catch(() => ({})));

  return Boolean(body.user?.is_superuser ?? body.is_superuser);
}