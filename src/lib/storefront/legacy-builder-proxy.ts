/** Paths redirected to `/` by `src/proxy.ts` on configured storefront tenants. */
export const LEGACY_BUILDER_PREFIXES = [
  '/dashboard',
  '/wizard',
  '/composer',
  '/calendar',
  '/settings',
  '/preview',
] as const;

export function pathnameBlockedByLegacyBuilderProxy(pathname: string): boolean {
  const path = pathname.split('?')[0] || pathname;
  return LEGACY_BUILDER_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

export { storefrontManagerReturnPath } from '@/lib/storefront/storefront-post-auth';