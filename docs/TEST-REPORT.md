# Verification test report

**Branch:** `cursor/plan-product-limits-scroll-9e87` (local, not pushed)  
**Patch base:** `ea776a3`  
**Real backend API:** `https://3pillars.pythonanywhere.com/api`  
**Production tenant (superuser e2e):** `122e452e-10a8-4646-ae18-880935f0ce96` ("happy chickens")

## Summary

**Tip SHA:** `d5e5d0649da7486566a9021aa4019400b9cc0420` on `cursor/plan-product-limits-scroll-9e87`.

**Build:** `rm -rf node_modules .next && npm ci && npm run build` — **PASS**, exit 0, **no** `Warning:` lines in build output.

**Mock e2e:** `npm run test:e2e` — **22/22** pass (includes owner a11y axe, news tenant headers, onboarding M2a launch).

**AI refund:** `npm run test:ai-usage` — **12/12** pass (`ai-usage-refund.test.ts` — refund POST on backend failure, no refund on mock reserve-only).

**Real-backend smoke:** `npm run test:e2e:real-backend` — **3/3** pass.

**Vercel verify:** `npm run verify:vercel-production` — matrix **PASS**.

**Real-backend superuser owner (credentials on operator box):** O1/O2/O4/O5/O6/O7 pass; **O3** expects 403 with plain copy `Only the shop owner can request a reset.` + real `debugError` (non-owner superuser on happy-chickens tenant). Backend owner-task permission remains **Blocked** (`JBeggs/3pillars-backend`).

## How to run

| Command | What it exercises |
| --- | --- |
| `npm run build` | Production Next.js build |
| `npm run test:e2e` | API debug audit, serverless policy unit tests, mock + `VERCEL=1` production `next start` Playwright |
| `npm run test:e2e:real-backend` | Unauthenticated real-backend smoke (`E2E_REAL_BACKEND_VERIFY=1`) |
| `npm run test:e2e:real-backend-owner` | Superuser owner flows (requires credentials; skips if unset) |
| `npm run verify:vercel-production` | `MOCK_API=false`, `AI_USAGE_BACKEND=true`, curl matrix vs 3pillars |

### Required Vercel / production env (names only)

| Variable | Why |
| --- | --- |
| `VERCEL=1` | Writable root → `/tmp`, draft disk policy |
| `AI_USAGE_BACKEND=true` | Durable AI counters on 3pillars (required on Vercel) |
| `SHOW_DEBUG_ERRORS=true` | Surface `debugError` for caught failures (staging/debug) |
| `NEXT_PUBLIC_API_URL` | Defaults to 3pillars; set if API host differs |
| `AI_API_KEY` / `AI_BASE_URL` | Owner/onboarding AI routes |
| `GITHUB_TOKEN` / `GITHUB_REPO` | Publish and paid site reset commits |
| `MOCK_API` / `NEXT_PUBLIC_MOCK_API` | Must be **false** in production |

### Real-backend superuser owner spec

- **Spec:** `e2e/real-backend-owner-flows.spec.ts`
- **Script:** `npm run test:e2e:real-backend-owner`
- **Credentials (env only, never logged):** `E2E_SUPERUSER_EMAIL`, `E2E_SUPERUSER_PASSWORD`
- **Fixture:** `e2e/fixtures/site-config-real-backend-company.json`

---

## Flow checklist

| Flow | How tested | Result | Notes |
| --- | --- | --- | --- |
| Owner sign-in → dashboard | Mock browser | PASS | E2E (1) |
| Owner sign-out | Mock browser | PASS | E2E (S4); Sign out on `/products` storefront manager chrome |
| Superuser start-over / new site | Mock browser | PASS | E2E (3); `DELETE /api/onboarding/progress` → 200 |
| Progress DELETE debug (no auth, launched) | Mock API | PASS | E2E (7) |
| Progress DELETE debug (no auth, launched) | Real API (`verify:vercel-production`) | PASS | 403 + technical `debugError` |
| Paid site reset (request → approve → onboarding) | Mock browser | PASS | E2E (2); mock approve helper |
| Product quick-add 5 images / edit 5/5 | Mock browser | PASS | E2E (4); gallery multi-upload + e2e build stamp |
| AI editor all tabs + save | Mock browser | PASS | E2E (5) |
| SEO suggest AI failure body + debug | Mock browser | PASS | E2E (8) |
| Debug errors UI (`SHOW_DEBUG_ERRORS`) | Mock browser | PASS | E2E (6) |
| Writable wipe → superuser DELETE progress | Mock browser | PASS | E2E (9) |
| Writable wipe → PUT progress (unlaunched) | Mock browser | PASS | E2E (10); disk optional on Vercel |
| Storefront home + product page | Mock browser | PASS | E2E (S1) |
| Cart + contact form API | Mock browser | PASS | E2E (S2) |
| Shopper register + login | Mock browser | PASS | E2E (S3) |
| Check availability | Real API | PASS | Smoke (R1), verify matrix |
| Onboarding AI session / usage | Real API | PASS | Smoke (R2), verify matrix |
| Bad store manager sign-in message | Real API | PASS | Smoke (R3) |
| SEO suggest unauthenticated | Real API | PASS | Verify matrix 401 + `debugError` |
| Superuser sign-in → owner dashboard | Real-backend-superuser | **PASS** (operator) | O1 |
| Superuser start-over (production tenant) | Real-backend-superuser | **PASS** (operator) | O2 |
| Site reset request + status | Real-backend-superuser | **PASS** (frontend UX on 403) | O3; owner-only message + debugError; backend permission Blocked |
| Settings save (no deploy) | Real-backend-superuser | **PASS** (operator) | O4 |
| Editor save | Real-backend-superuser | **PASS** (operator) | O5 |
| SEO suggest success or real provider error | Real-backend-superuser | **PASS** (operator) | O6–O7 |
| Onboarding chat → launch (full) | — | **NOT RUN** | Destructive / long; no automated coverage |
| Logo/banner generation (real AI) | — | **NOT RUN** | Needs live `AI_API_KEY` + allowance |
| Storefront forgot-password | Mock browser | **PASS** | E2E (F1) |
| Shopper flows vs real 3pillars catalog | — | **NOT RUN** | Mock catalog only in default fixture |
| Platform change requests (disk) | — | **NOT RUN** | Ephemeral JSON under `/tmp` on Vercel |

---

## Root causes fixed (local commits since `ea776a3`)

| Issue | Root cause | Fix |
| --- | --- | --- |
| Start-over `DELETE /api/onboarding/progress` → `draft_clear_failed` | Cookie set on `NextResponse` after `cookies()` read (App Router) | `cookies().set` on request jar (`9109540`) |
| SEO suggest empty ~12-byte 502 | Generic `error`; provider failures not mapped | `ownerRouteErrorResponse` + AI message mapping (`9109540`) |
| Friendly string in `debugError.message` | `attachOnboardingResponseMeta` used `error` when no `cause` | Strip `debug.message` unless `cause` passed (`9109540`) |
| Onboarding draft “persistence” on Vercel | `/tmp` drafts treated as durable | Skip draft disk when `VERCEL` && !mock (`632a81f`) |
| Local AI usage on Vercel | `ai-usage.json` in `/tmp` | Require `AI_USAGE_BACKEND` on Vercel (`632a81f`) |
| API `catch` without `debugError` | Raw `NextResponse.json` in store/publish routes | `apiRouteErrorResponse` / audit test (`632a81f`) |
| Mock e2e owner sign-out flake | Sign out only on storefront manager chrome, not `/owner` alone | E2E navigates to `/products` (S4) |
| Dashboard logout icon a11y | Icon-only control, title only | `aria-label="Sign out"` on navbar logout (`navbar.tsx`) |
| Product quick-add e2e “Network error” | Stale `.next` built with `MOCK_API=false` after verify script | `e2e/ensure-e2e-build.sh` rebuilds when mock profile changes |
| `next build` fails: `Cannot find module '@playwright/test'` | e2e specs import Playwright; lockfile had `playwright` only; tsconfig included `e2e/` | `@playwright/test` devDependency + `e2e` excluded (`d693aef`) |
| Real-credential run hit mock Playwright server | Mock config matched `real-backend-*.spec.ts` | `testIgnore` (`ae9315e`) |
| O3 reset test passed on 403 | Assertion was only `< 500` | Requires 200 + evidence logs (`e13d3ac`) |
| Turbopack traces whole project for writable paths | Dynamic `path.join(os.tmpdir(), …)` and `serverWritablePath` | `turbopackIgnore` + static Vercel subdir |

---

## Known gaps

1. **Site reset for non-owner superuser** — backend 403 on owner tasks endpoint (operator run).
2. **Read-only cwd during verify** — not enforced in automation (e2e swaps `site-config.json` on disk).
3. **Cross-isolate draft reads** — by design use browser `localStorage` + company PATCH; server draft file disabled on Vercel.
4. **Paid reset completion on production** — intentionally not approved in e2e (avoids live tenant wipe).
5. **Stale client bundle** — run `npm run test:e2e` after `verify:vercel-production` triggers automatic rebuild via build stamp (fixed locally).

---

## Prioritised improvements (not implemented unless marked fixed above)

### High

| Item | Why | Suggested fix |
| --- | --- | --- |
| Owner `/owner` shell lacks visible Sign out | Superuser/owner must leave via storefront nav or dashboard; confusing on mobile | Reuse `storefront-account-nav` sign-out on owner layout |
| Full superuser CI against tenant `122e452e-…` | Only way to prove production owner paths | Store creds in CI secrets; run `test:e2e:real-backend-owner` on schedule |
| `AI_USAGE_BACKEND` misconfig on Vercel | Silent wrong allowances if unset | Fail deploy check / document in Vercel env template (required) |

### Medium

| Item | Why | Suggested fix |
| --- | --- | --- |
| Shopper forgot-password e2e | Storefront auth regressions undetected | Playwright flow against mock + real API error bodies |
| Onboarding launch e2e | Long path; highest business risk | Scripted launch with mock publish only |
| Platform change requests on Vercel | JSON store in `/tmp` | Move to DB or disable feature flag on serverless |
| WCAG focus order on owner settings | Long forms; skip links missing | Audit `OwnerSettingsPanel` headings/labels |
| Product image upload flake under load | E2E (4) timed out at 120s | Dedicated mock upload endpoint + retry budget in UI |

### Low

| Item | Why | Suggested fix |
| --- | --- | --- |
| Announcement bar dismiss in e2e | Can steal focus in snapshots | `data-testid` + dismiss helper |
| `verify:vercel-production` read-only fs | Closer to Vercel | Optional `chmod -R a-w` post-build step in script |
| Consolidate real-backend Playwright configs | Two ports 3011/3012 | Single config with projects |
| News/magazine owner flows | Not in checklist | Extend e2e when `siteMode: news` fixture exists |

---

## Patch artifacts

Generated with:

```bash
git format-patch ea776a3..HEAD -o /opt/cursor/artifacts/patches/
git diff ea776a3..HEAD --binary > /opt/cursor/artifacts/patches/all.patch
```

See release notes in commit messages for file-level detail.