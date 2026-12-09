# Next merge checklist

Companion notes for merging `cursor/plan-product-limits-scroll-9e87` → `main` on **JBeggs/site-builder-new**.  
This file is mirrored to **JBeggs/site-builder-testing** `main` on the same commit push for QA.

## Go-live / owner setup

- Turn `SHOW_DEBUG_ERRORS` off in Vercel before going live.
- **Yoco & PayFast:** Each provider needs the owner's **own** merchant account created and verified, with its gateway keys added (deployment env or 3pillars integration settings), before online card payments will work. Until keys are in place, storefront checkout uses WhatsApp/email enquiry (no customer-facing payment errors).

## Vercel / draft saves

- Onboarding progress saved from the app goes to **`onboarding-drafts`** (GitHub branch) and `/tmp` or `.data/` — **not** `main`. `vercel.json` disables deploys for that branch and `scripts/vercel-should-build.sh` skips builds when a commit only touches draft files.
- GitHub draft commits are **debounced** (~3 minutes per browser session); launches and `site-config.json` publishes still merge to `main` and deploy normally.

## Pre-merge verify

- [ ] `npm run build`
- [ ] All `npm run test:*` scripts
- [ ] `npm run test:viewport-overflow` and `test:viewport-overflow-detection`
- [ ] Launch fails loudly when `GITHUB_TOKEN` / `GITHUB_REPO` are missing (no silent mock publish)
- [ ] Owner dashboard shows payment setup notice when card checkout is on but gateway keys are absent
- [ ] `npm run test:vercel-should-build`