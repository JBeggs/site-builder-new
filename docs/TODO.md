# Fix round TODO (`cursor/plan-product-limits-scroll-9e87`)

- [x] **H1 (frontend)** Site reset 403: user message `Only the shop owner can request a reset.` + `debugError` with real backend error; no `/v1/admin/tasks/` fallback.
- [ ] **Blocked: H1 (backend)** `/v1/admin/tasks/owner/` superuser permission — `JBeggs/3pillars-backend` (separate agent).
- [x] **H2** `ai-client.ts` includes `error.cause` in thrown fetch failures (`fetch-error-message.ts`).
- [x] **H3** Site reset network errors carry real `cause` into `debugError` (no generic 502-only replacement).
- [x] **H4** Visible **Sign out** on `/owner` (`OwnerSignOutButton`).
- [x] **H5** `AI_USAGE_BACKEND` fails fast on Vercel when unset (`instrumentation.ts` + `.env.example`).
- [x] **H6** GitHub Actions `workflow_dispatch` for `test:e2e:real-backend-owner` (`.github/workflows/real-backend-owner-e2e.yml`); documented in README.
- [x] **M1** Shopper forgot-password `/account/forgot-password` + mock e2e (`storefront-forgot-password.spec.ts`).
- [x] **M2** Onboarding mock publish e2e (`onboarding-launch-mock.spec.ts`; `mockPublishFiles` when `MOCK_API`).
- [x] **M3** Platform change requests disabled on Vercel serverless with clear 503 (`platform-change-request-server.ts`).
- [x] **M4** `OwnerSettingsPanel` skip link + `#owner-settings-main` focus target.
- [x] **M5** Product upload e2e via `/api/test/e2e/product-image-upload` when `NEXT_PUBLIC_E2E_TEST_HELPERS=true`.
- [x] **L1** Announcement `data-testid` + `dismissStorefrontAnnouncement` + e2e.
- [x] **L2** `verify:vercel-production` optional read-only dirs when `VERCEL_VERIFY_READONLY=1`.
- [x] **L3** Single real-backend Playwright config with `smoke` + `owner` projects.
- [x] **L4** News fixture + owner smoke (`site-config-news.json`, `news-owner-smoke.spec.ts`).
- [x] **News tenant headers** `X-Company-Id` + `X-Company-Slug` on published article list fetches (any company slug, not hardcoded).
