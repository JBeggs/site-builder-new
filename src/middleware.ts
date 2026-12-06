import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const LEGACY_BUILDER_PREFIXES = [
  '/dashboard',
  '/wizard',
  '/composer',
  '/calendar',
  '/settings',
  '/preview',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (LEGACY_BUILDER_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};