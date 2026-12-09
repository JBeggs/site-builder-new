export const AUTH_SESSION_EXPIRED_EVENT = 'sitebuilder:auth-session-expired';

/** Fired after storefront unified sign-in persists owner tokens (AuthProvider listens). */
export const STOREFRONT_OWNER_SESSION_EVENT = 'sitebuilder:storefront-owner-session';

export function notifyAuthSessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
}