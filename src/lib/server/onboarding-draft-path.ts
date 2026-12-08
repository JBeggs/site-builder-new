import path from 'path';

/** Writable on Vercel serverless; local dev uses repo root for easy inspection. */
export function resolveOnboardingDraftPath(): string {
  const override = process.env.ONBOARDING_DRAFT_PATH?.trim();
  if (override) return override;
  if (process.env.VERCEL) {
    return path.join('/tmp', 'onboarding-draft.json');
  }
  return path.join(process.cwd(), 'onboarding-draft.json');
}

export function onboardingDraftOnServerless(): boolean {
  return Boolean(process.env.VERCEL);
}