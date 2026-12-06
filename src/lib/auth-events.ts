export const AUTH_SESSION_EXPIRED_EVENT = 'sitebuilder:auth-session-expired';

export function notifyAuthSessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
}