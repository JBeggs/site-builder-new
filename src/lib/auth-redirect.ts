/** Build sign-in URL with post-login return path (unified storefront login). */
export function loginUrlWithReturn(returnPath: string): string {
  const next = returnPath.startsWith('/') ? returnPath : `/${returnPath}`;
  return `/account/login?next=${encodeURIComponent(next)}`;
}

export function storefrontLoginUrl(options?: { owner?: boolean; next?: string }): string {
  const params = new URLSearchParams();
  if (options?.owner) params.set('owner', '1');
  if (options?.next) params.set('next', options.next);
  const q = params.toString();
  return q ? `/account/login?${q}` : '/account/login';
}