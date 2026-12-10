# Fix round TODO (`cursor/plan-product-limits-scroll-9e87`)

- [x] **H1 (frontend)** Site reset 403: user message `Only the shop owner can request a reset.` + `debugError`; no `/v1/admin/tasks/` fallback; dashboard error state (not stuck loading).
- [ ] **Blocked: H1 (backend)** `/v1/admin/tasks/owner/` superuser permission — `JBeggs/3pillars-backend` PR #15 (separate agent).
- [x] **H2** `ai-client.ts` includes `error.cause` in thrown fetch failures.
- [x] **H3** Site reset network errors carry real `cause` into `debugError`.
- [x] **H4** Visible **Sign out** on `/owner`.
- [x] **H5** `AI_USAGE_BACKEND` fails loudly on **AI routes** when unset on Vercel (`resolve-ai-usage` / `/api/ai/usage`); non-AI pages still load.
- [x] **H6** GitHub Actions `workflow_dispatch` for `test:e2e:real-backend-owner`.
- [x] **M1** Shopper forgot-password + mock e2e.
- [x] **M2** Onboarding launch e2e: unlaunched `POST /api/onboarding/confirm` (mock publish) + owner re-publish spec.
- [x] **M3** Platform change requests disabled on Vercel serverless with clear 503.
- [x] **M4** Owner a11y: skip links, one `h1`, `@axe-core/playwright` on overview/settings/editor (serious/critical).
- [x] **M5** Product upload e2e via dedicated mock upload route.
- [x] **L1** Announcement dismiss helper + e2e.
- [x] **L2** `verify:vercel-production` runs read-only fs check by default (`VERCEL_VERIFY_SKIP_READONLY=1` to opt out).
- [x] **L3** Single real-backend Playwright config (`playwright.real-backend-owner.config.ts` removed).
- [x] **L4** News e2e: renders articles + asserts `X-Company-Id` / `X-Company-Slug` on list fetch (e2e helper).
- [x] **News tenant headers** Published article reads send slug/id from site config (not hardcoded Riverside).
- [x] **Box verify (Dec 10)** O3 read-only reset-status; O3b dashboard 403 UI; O6/O7 no default AI spend (`E2E_ALLOW_AI_SPEND=1` for O6b); `/api/ai/usage` real errors; article list throws on backend failure; verify kills next server group.