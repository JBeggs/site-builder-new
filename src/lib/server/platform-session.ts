import { mockApiEnabled } from './mock-backend';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export type PlatformSession = {
  email: string;
  profileRole: string | null;
  isStaff: boolean;
};

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/** Platform staff / admin profile — not storefront `business_owner` sessions. */
export function isPlatformStaffSession(session: PlatformSession): boolean {
  if (session.isStaff) return true;
  return session.profileRole === 'admin';
}

export function bearerTokenFromRequest(request: Request): string | null {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const token = authorization.slice('Bearer '.length).trim();
  return token || null;
}

export async function resolvePlatformSession(request: Request): Promise<PlatformSession | null> {
  const accessToken = bearerTokenFromRequest(request);
  if (!accessToken) return null;

  if (mockApiEnabled()) {
    const testEmail = request.headers.get('x-test-user-email') || undefined;
    if (accessToken === 'mock-platform-staff') {
      return {
        email: testEmail || 'jody@3pillars.co.za',
        profileRole: 'admin',
        isStaff: true,
      };
    }
    if (accessToken === 'mock-access') {
      return {
        email: testEmail || 'owner@example.com',
        profileRole: 'business_owner',
        isStaff: false,
      };
    }
    if (accessToken === 'mock-visitor') {
      return {
        email: testEmail || 'visitor@example.com',
        profileRole: 'user',
        isStaff: false,
      };
    }
    return null;
  }

  const res = await fetch(`${API_BASE_URL}/auth/user/`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const body = unwrap<{
    email?: string;
    user?: { email?: string; is_staff?: boolean };
    profile?: { role?: string };
  }>(await res.json().catch(() => ({})));

  const email = (body.email || body.user?.email || '').trim();
  if (!email) return null;
  return {
    email,
    profileRole: body.profile?.role ?? null,
    isStaff: Boolean(body.user?.is_staff),
  };
}