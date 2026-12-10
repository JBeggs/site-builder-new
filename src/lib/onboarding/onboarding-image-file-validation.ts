const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

export function isAllowedOnboardingImageMime(mime: string): boolean {
  return ALLOWED_IMAGE_MIME.has(mime.toLowerCase());
}

export function isAllowedOnboardingImageDataUrl(dataUrl: string): boolean {
  const m = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
  if (!m) return false;
  return isAllowedOnboardingImageMime(m[1]);
}