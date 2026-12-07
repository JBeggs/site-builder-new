/** Trim, validate, and normalize user-entered contact fields. */

const EMAIL_RE =
  /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?\.[a-z]{2,63}$/i;

const HTTP_URL_RE =
  /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export function parseEmailInput(
  text: string
): { ok: true; value: string } | { ok: false } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false };
  const lower = trimmed.toLowerCase();
  if (!EMAIL_RE.test(lower)) return { ok: false };
  return { ok: true, value: lower };
}

/** @deprecated use parseEmailInput */
export function extractEmail(text: string): string | null {
  const parsed = parseEmailInput(text);
  return parsed.ok ? parsed.value : null;
}

export function parseSaPhoneInput(
  text: string
): { ok: true; value: string } | { ok: false } {
  const trimmed = text.trim();
  if (!trimmed || !/^[\d\s()+-]+$/.test(trimmed)) return { ok: false };
  const digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('27') && digits.length === 11) {
    return { ok: true, value: trimmed.replace(/\s+/g, ' ').trim() };
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return { ok: true, value: trimmed.replace(/\s+/g, ' ').trim() };
  }
  return { ok: false };
}

export function parseHttpUrlInput(
  text: string
): { ok: true; value: string } | { ok: false } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false };
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (!HTTP_URL_RE.test(withProto)) return { ok: false };
    const u = new URL(withProto);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false };
    if (!u.hostname.includes('.')) return { ok: false };
    return { ok: true, value: u.href };
  } catch {
    return { ok: false };
  }
}