import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { pathnameBlockedByLegacyBuilderProxy } from '@/lib/storefront/legacy-builder-proxy';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathnameBlockedByLegacyBuilderProxy(pathname)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};