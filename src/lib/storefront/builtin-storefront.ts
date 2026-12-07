import { loginUrlWithReturn } from '@/lib/auth-redirect';

/**
 * Auth and account URLs included on every configured storefront after onboarding publish.
 * Single-repo deploy: updating the app + redeploying activates these for existing site-config.json files.
 */
export const BUILTIN_STOREFRONT_AUTH = {
  customerLogin: '/account/login',
  customerSignup: '/account/signup',
  customerAccount: '/account',
  ownerLogin: loginUrlWithReturn('/dashboard'),
  checkoutLogin: '/account/login?next=/checkout',
} as const;