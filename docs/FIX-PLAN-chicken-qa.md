# Fix plan — Happy Hen Poultry Farm QA (site-builder-testing)

**Scope:** Investigation in `JBeggs/site-builder-new` (Next.js). Django backend is **`JBeggs/3pillars-backend`** (private). `gh repo clone` and GitHub contents API were **not usable from the agent VM** (clone GraphQL miss / contents 404); backend line references below are **inferred from frontend contracts** and `docs/BACKEND_COMMERCE.md` unless noted.

**Owner rules (all fixes):** one code path, no silent retries/fallbacks, surface real errors when `SHOW_DEBUG_ERRORS`; WCAG AA; Django migrations in repo; settings saves must not deploy; E2E against real API with Vercel-like non-persistent storage (`.data/` writable stores).

---

## Priority overview

| Priority | IDs | Theme |
|----------|-----|--------|
| P0 Launch blockers | 1, 2, 3, 4j, 8 | Ship / pay / complete onboarding |
| P1 Data wrong | 4a–i, 5, 6a–j, 7c, 8 | Wrong or missing business data |
| P2 Cosmetic / UX | 4g, 6c, 6e, 7a–b, 3 prompts, cart page | Polish |

---

## Batch A — Backend (`3pillars-backend`)

### A1. Product `image` required on create (Bug 2)

- **Symptom:** `POST /v1/products/` → 400 `{"image":["This field may not be blank."]}` when wizard skipped product photo.
- **Cause:** Serializer / model treats `image` as required non-blank. Frontend launch sends `image: ""` and `images: [""]` when there is no upload and no logo (`src/lib/server/site-publish.ts` ~129–147, `src/lib/server/backend-server.ts` ~259–262).
- **Fix:** Allow `null`/blank `image` on create **or** document-only path: accept omitted `image` and default server-side to a neutral placeholder URL (prefer **optional field + null** over silent placeholder if product must stay honest in admin). Add migration if the field is currently `blank=False`.
- **Size:** **S**
- **Test:** Register owner via onboarding API flow; `POST /v1/products/` with name, price, description, category, **no** `image` key → 201. Repeat with explicit `null`. Existing products with images unchanged.

### A2. Cart line pricing in storefront API (Bug 6i)

- **Symptom:** Drawer lines show `Product` / `R 0,00` while cart total is correct.
- **Cause (frontend mapping):** `mapCartPayload` uses `unit_price || product.price` (`src/lib/server/storefront-public-api.ts` ~91–100). If the API returns `line_total` only, or nested `product` without `price`, line price becomes `0`.
- **Fix (backend):** Ensure `GET /v1/public/storefront/carts/me/` (and cart mutation responses) include `unit_price` (string decimal) per item **or** embed `product.price` on each line. Prefer stable `unit_price` captured at add-to-cart time.
- **Size:** **S**
- **Test:** Add priced product to cart via storefront API; assert each item has non-zero `unit_price`; site-builder cart drawer shows same amount as subtotal math.

### A3. Plan checkout `success_url` / `cancel_url` (Bug 8)

- **Symptom:** Yoco return → `https://3pillars-frontend.vercel.app/owner/billing/plan?paid=1` (404).
- **Cause:** `backendPlanCheckout` sends only `plan_id`, `interval`, optional `domain` (`src/lib/server/billing-plan-backend.ts` ~55–61). No `success_url`/`cancel_url`. Production backend likely builds URL from a **stale `FRONTEND_*` setting**. Mock already uses `/owner?billing_return=1&checkout_id=…` (`src/lib/server/mock-backend.ts` ~829).
- **Fix:** Accept `success_url` and `cancel_url` on `POST /api/v1/billing/plan-checkout/` (same pattern as credits checkout in `docs/BACKEND_COMMERCE.md`). Use request values when present; validate host allowlist. Deprecate hard-coded `3pillars-frontend` default.
- **Size:** **M** (settings + validation + migration if URLs stored)
- **Test:** Start checkout from `site-builder-testing.vercel.app`; Yoco sandbox returns to `https://<tenant>/owner?billing_return=1&checkout_id=…`; `useOwnerBillingReturn` polls and clears pending checkout.

**Note:** Commit `7bc67e2` cited in QA is **not** on `cursor/plan-product-limits-scroll-9e87` or this doc branch; likely a local/unpushed frontend patch. **Frontend must still send URLs** (Batch B8) even after backend accepts them.

### A4. (Optional) Bulk product import performance (Bug 5)

- **Symptom:** ~35s for 10 creates.
- **Cause:** Sequential `POST /v1/products/` from browser (`products-manager.tsx` ~450–479).
- **Fix:** Optional `POST /v1/products/bulk/` (transactional per row errors) — only if product limits allow; otherwise keep sequential and fix frontend progress UI.
- **Size:** **L**
- **Test:** Import 10-row CSV under plan limit; wall time and error reporting.

### A5. Owner `first_name` / `last_name` on registration (Bug 4i)

- **Symptom:** Owner names blank in backend.
- **Cause:** Onboarding never collects names; register sends `first_name: state.firstName || ''` (`src/lib/server/onboarding-auth.ts` ~136–142, `backend-server.ts` ~103–104).
- **Fix:** Either require names on `POST /api/auth/register/` (breaking) **or** keep optional and rely on frontend collection (Batch B14). Backend: ensure empty strings do not violate constraints; expose names on `GET /api/v1/companies/me/` user if needed.
- **Size:** **S** (validation only)
- **Test:** Register with names set from API; profile shows names in owner/dashboard greeting.

---

## Batch B — Frontend (`site-builder-new`)

### B1. Answer review model / env (Bug 1)

- **Symptom:** `POST /api/onboarding/answer-review` 500 when provider returns 404 for retired `gemini-2.0-flash`.
- **Cause:** Runtime model is `process.env.AI_MODEL` (`src/lib/server/ai-client.ts` ~41, default `gemini-2.5-flash`). Stale **docs/env**: `.env.example` ~12, `README.md` ~28–55 still say `gemini-2.0-flash`. Vercel env was wrong at QA time.
- **Fix:** Update `.env.example` + README to `gemini-2.5-flash` (match code). Add startup log line in `aiConfigured()` path or health route listing resolved model (no secret). No runtime fallback to another model.
- **Retest blocker:** After launch, `answer-review` returns **403 `site_launched`** when `site-config.json` exists (`src/app/api/onboarding/answer-review/route.ts` ~10–15). For QA of fix 1 on a launched tenant: use **unlaunched** preview (`site-config-unlaunched` fixture) or temporary E2E override route — do not weaken production guard.
- **Size:** **S**
- **Test:** `AI_MODEL=gemini-2.5-flash`, unlaunched config, complete onboarding state → answer-review 200 with proposals or explicit `aiStatus: failed` + debug body when key missing.

### B2. Launch without product image (Bug 2)

- **Symptom:** Skip photo → launch creates account then fails on product create; wizard cannot recover; start-over loses brand assets.
- **Cause:** `provisionBackendAfterAuth` sets `imageUrl = company.logo_url || ''` and always posts `image` (`site-publish.ts` ~129–147). Empty string triggers A1.
- **Fix (choose one primary path, align with backend A1):**
  1. **Preferred with backend optional image:** When no `draft.imageDataUrl` and no logo URL, **omit** `image`/`images` keys in `serverCreateProduct` JSON (adjust `backend-server.ts` to not spread empty strings).
  2. **If backend keeps required image:** Use the same placeholder as owner dashboard (`normalizeOwnerProductWrite` → `placehold.co`, `owner-product-write-payload.ts` ~56–57) at launch only when no photo/logo.
- **Atomicity / resume:** Launch order in `confirm/route.ts` ~169–200 is register/login → `provisionBackendAfterAuth` (products) → `commitSiteConfigToRepo`. On product failure, `launchStepErrorResponse` sets `resume: true` with tokens (`~60–80`) but UI must re-open review/launch with `productRefs` partial state (`state.productRefs` idempotency in `site-publish.ts` ~118–151). Add explicit launch step UI: “fix products” on review panel; **do not** call `hardResetOnboardingSession` on failure. Persist `productRefs` to server draft after each created product.
- **Size:** **M**
- **Test:** E2E: one product, skip photo, launch succeeds; product visible on storefront. Induce 400 after first product → relaunch creates no duplicate products (only remaining drafts).

### B3. Brand image generation — second run, artifacts, usage (Bug 3)

| Sub-issue | Cause (file:line) | Fix |
|-----------|-------------------|-----|
| No artifacts / 90s timeout | Cursor agent completes but artifact paths don’t match `artifacts/onboarding-brand/{stem}-{kind}-N.png` (`onboarding-brand-image-cursor.ts` ~314–326); or run never finishes | Harden prompts; log `artifactPathsListed`; fail with `AiImageGenerationError` only (no raw stack to client). Verify `CURSOR_BRAND_REPO_*` env on Vercel matches repo that receives artifacts. |
| Raw stack / 500 | `onboardingGenerationErrorFromUnknown` / `SHOW_DEBUG_ERRORS` leaking upstream | Ensure client receives `errorCode` + optional `debugError` object, not stack string in `assistantMessage` (`onboarding-api-response.ts`, brand image handlers). |
| Retry doesn’t start | `POST /api/onboarding/generate-images` returns 409 if non-stale `brandImageCursorJob` same kind (`generate-images/route.ts` ~67–95) | On regen (`REGEN_LOGO_TOKEN` / `REGEN_BANNER_TOKEN`), clear `brandImageCursorJob`, `imageGenerationError`, job cache (`brand-image-job-result-store.ts`), and session storage before `pendingImageGeneration` (`use-onboarding-brand-image-generation.ts` ~770+). |
| Banner error says “Logo generation” | Wrong `kind` passed to `failBrandImageGeneration` / client copy | Audit `activeBrandImageGenerationKind` (`brand-image-generation.ts`) on banner failures. |
| Logo ignores business name | Prompt includes name (`onboarding-brand-image-cursor.ts` ~77); `LOGO_NOTES_BUSINESS_NAME_TOKEN` path in script | Ensure `businessName` is set before logo step; pass `ownerLogoNotes` when owner picks “use business name”. |
| Banner has text despite “no text” | Prompt says “No tiny unreadable text” but not “no lettering” (`~108`) | Add explicit “no words, letters, or brand name text in image; photography/illustration only”. |
| AI counter stays 0 | Usage committed in `commitBrandImageGenerationUsage` only on success (`onboarding-brand-image-usage.ts`); consume may use onboarding session not owner JWT | After successful done, assert `commitBrandImageGenerationUsage` runs once (`usageCommitted` flag on job). Surface consume failures in UI (no silent 0). |
| 300 char cap | `LOGO_GENERATION_NOTES_MAX_LENGTH = 300` (`logo-generation-notes.ts` ~1) | Product decision: raise cap (e.g. 600) with WCAG screen reader `aria-describedby` counter, or document limit in UI. |
| Duplicate chat bubbles | User bubble stores friendly `display` but `displayUserChatContent` rewrites tone as brand colours (`onboarding-user-message.ts` ~155–165) **or** image row shows label twice (`onboarding-chat-message-list.tsx` ~135–145) | Restrict colour relabeling to `phase === 'brand_colors'`. For uploads, show thumbnail **or** caption, not both. |

- **Size:** **L** (aggregate)
- **Test:** Mock Cursor in CI (`mockApiEnabled`); E2E: generate logo → regen logo → generate banner; usage increments once per success; failed run shows actionable error, regen starts new job; Vercel: run brand-image health route.

### B4. Wizard input / flow (Bug 4)

| Sub | Cause | Fix | Size |
|-----|--------|-----|------|
| **4a** Tone shown as brand colours | `applyBrandColorsFromMessage` matches “warm/amber” for any user message in `userMessageDisplayText` (`onboarding-user-message.ts` ~155–165; `brand-colors-protocol.ts` ~93–94) | Only format as brand colours when `phase === 'brand_colors'` or message is protocol/`palette:`/`brand_colors:apply:`. | S |
| **4b** “email, phone” rejected | `interpretQuickReply` contact phase requires single valid email **or** phone (`onboarding-quick-reply-intent.ts` ~125–141) | If `contactCollectField === 'phone'` and message lists intent (“email, phone”), accept and prompt for phone only; or split on comma and take first valid field. | S |
| **4c** Stale `#4F46E5` in input | Default preview colour in composer (`onboarding-app.tsx` ~1478, ~1773) | Bind preview to `state.brandColor` only after brand step; clear composer placeholder when leaving brand_colors. | S |
| **4d** Hex doesn’t stick | Custom hex path in `onboarding-script.ts` `brand_colors` + `OnboardingColorPicker` confirm (`onboarding-color-picker.tsx` ~31–45) | Ensure `onConfirm` sends `brand_colors:apply:primary:accent` and script applies before advancing; sync picker state from state on phase entry. | M |
| **4e** `__owner_email_use_existing__` in chat | Token not in `OUTBOUND_LABELS` / `INTERNAL_QUICK_REPLY_TOKENS` (`onboarding-user-message.ts`); `prepareOutboundChatMessage` may leave raw token (`onboarding-restore.ts` ~348–351) | Map `OWNER_EMAIL_*` tokens in `displayInternalQuickReplyToken`; never persist raw token in `message.content` — store display label only. | S |
| **4f** Odd product descriptions | Template inserts “Draft — edit before saving” and duplicated “You wrote:” (`onboarding-products.ts` ~18–23, `onboarding-script.ts` ~1564–1565) | Shorten template; use owner text as description when they confirm without boilerplate prefix. | S |
| **4g** Picker clipped | Colour panel in scroll shell (`onboarding-app.tsx` brand UI section) | Ensure picker panel `overflow-y-auto`, min height, and `scrollIntoView` on brand_colors (WCAG focus). | S |
| **4h** About in header + description | Free-text page content sets `heading` and `intro` both to same string (`onboarding-script.ts` ~1468–1474); `syncAboutFromPageContent` | For about page, set `heading` to `About {companyName}` and `intro` only to body; do not duplicate full blob in site header SEO. | M |
| **4i** No owner first/last name | No onboarding phase; register sends empty (`onboarding-auth.ts` ~141–142) | Add `account_names` step (or combine with email) before launch; WCAG labels; required fields with clear errors. | M |
| **4j** Jump to step 1 after launch | `mustChooseLanguageFirst` / `ensureLanguageFirst` can reset when `chatLanguage` missing (`language-gate.ts`, `onboarding-app.tsx` ~571–573) after publish clears state | On launch success, route to `/owner` or completion screen; do not remount chat with empty language. Persist `chatLanguage` through `complete` phase. | M |

- **Test:** Scripted unit tests per sub-bug; Playwright onboarding spec for contact, brand colours, tone message display, launch redirect.

### B5. CSV import & product manager (Bug 5)

- **Column mapping:** `parseProductCsv` assigns `cols[0]`…`cols[6]` by index (`products-csv.ts` ~60–69). Reordered columns break rows.
  - **Fix:** Parse header row; map by `PRODUCT_CSV_HEADERS` names; error if required columns missing.
- **Category ignored:** `bulkRowFromCsv` only matches existing categories (`bulk-product-row.ts` ~25–30). Only default “Shop” exists at launch.
  - **Fix:** Before bulk create, for each distinct `category_slug`, `GET` categories by slug or `POST /v1/categories/` with slug derived from CSV (backend may need unique slug); commit categories in repo if new endpoint. Single path: **create missing categories** then assign `categoryId`.
- **Counter “0 / 10” + “10 slot(s) left”:** Technically consistent when 0 products (`product-limits.ts`); confusing after failed import.
  - **Fix:** After import, refresh snapshot; show “0 products created” in result banner; switch to **list** tab on `ok > 0`.
- **List blank until refresh:** `loadAll` runs (`products-manager.tsx` ~496) but UI may stay on **bulk** tab with empty list visible elsewhere.
  - **Fix:** `setTab('list')` when `ok > 0`; optimistic prepend created products or force list remount.
- **Size:** **M**
- **Test:** CSV with two category slugs → categories created, products assigned; misordered columns with header row still parses; bulk success lands on list with rows visible without manual refresh.

### B6. Storefront (Bug 6)

| Sub | Cause | Fix | Size |
|-----|--------|-----|------|
| **6a** Uploaded banner unused | Hero uses `heroImageUrl` from published `brandAssets.bannerPublicPath` (`site-publish.ts` ~272); upload path may stay in state only | Ensure upload + `ONBOARDING_USE_BANNER_TOKEN` writes `bannerDataUrl` into `brandAssetsForRepoCommit`; republish sets `heroImageUrl` and `pageHeroes.home.imageUrl`. | M |
| **6b** Generic hero heading | Default `homeHeroDefaultHeading` (`storefront-copy.ts` ~6–8) used for H1; tagline only subline (`page-hero-content.ts` ~64–70) | If `config.tagline` set and no owner `pageHeroes.home.heading`, use tagline as H1 (truncate safely). | S |
| **6c** “Products in this category” / 8 cap | Hard-coded copy + `slice(0, 8)` (`house-category-shelves.tsx` ~85–96) | Configurable shelf title (e.g. “Our products”) and plan-based limit or “View all” when count > 8. | S |
| **6d** Delivery announcement vs collection | `announcementTextForSite` falls back to `DEFAULT_ANNOUNCEMENT_TEXT` delivery copy (`storefront-settings.ts` ~15–17) | At publish, set `storefront.announcementText` from feature consent / commerce (`collectionEnabled`, owner copy). | M |
| **6e** Owner bar overlaps search | Manager links + search in header (`house-header.tsx` ~78–96, `storefront-header-auth-links.tsx` ~31–32) | Stack manager links below search on `md` breakpoint or collapse into menu; preserve `overflow-x-auto` without covering search (`z-index`/flex wrap). | S |
| **6f** Footer address garbled | `buildSiteConfig` joins `address_street`, `address_city`, `address_country` (`site-config.ts` ~72–76) while launch also splits `addressLine` into city (`site-publish.ts` ~95–97) | Store structured address fields on company patch; **or** use single `addressLine` in config contact without duplicating city from street. | M |
| **6g** Product page horizontal overflow | Long titles / gallery (`shop/[slug]/page.tsx`, `product-buy-box.tsx`) | `min-w-0`, `overflow-x-hidden` on main; gallery `max-w-full` (audit `STOREFRONT_MAIN_PADDED_CLASS`). | S |
| **6h** Stale cart badge | `itemCount` from context; header may not re-render after add on another page | After `addLine`, call `refresh()` or lift cart state; ensure `CartProvider` wraps header. | S |
| **6i** Line price R0 | See A2 + `mapCartPayload` | Frontend: if `unit_price` missing, parse `line_total/quantity`. | S |
| **6j** Shipping preselected R0 | Default `deliveryMethod: 'standard'` (`checkout/page.tsx` ~53); `flatRateShippingZar` defaults 0 (`site-config-commerce.ts` ~7) | Default to `collect` when `collectionEnabled && flatRateShippingZar === 0`; show label “Collection (free)” first. | S |
| **6k** `/cart` 404 | No `app/cart/page.tsx`; checkout is `/checkout` | Add `app/cart/page.tsx` redirect to `/checkout` or minimal cart view (drawer parity). | S |

- **Test:** Storefront E2E on deployed tenant: hero image, tagline, announcement, cart/checkout, product detail viewport 320px.

### B7. Owner dashboard (Bug 7)

| Sub | Cause | Fix | Size |
|-----|--------|-----|------|
| **7a** Reset R500 top box | `SiteResetControl` on overview (`owner-dashboard.tsx` ~136) | Move under “Advanced” collapsible or settings tab; keep WCAG disclosure. | S |
| **7b** “Free, Free” | `formatPlanPriceLine` for `free` plan (`plan-display.ts` ~22–24) appends translated “Free” after label “Free” | Use single phrase: `label` only or “Free plan — R0”. | S |
| **7c** AI count wrong | Tied to Bug 3 usage commit + owner `/api/owner/ai-usage` backend sync | Fix consume/commit path; ring widget refresh on `dispatchAiUsageRefresh` after brand images. | M (depends B3) |

### B8. Yoco plan redirect (Bug 8 — frontend)

- **Cause:** No `success_url`/`cancel_url` sent to backend (`billing-plan-backend.ts` ~55–61). Consumer expects `/owner?billing_return=1` (`use-owner-billing-return.ts` ~31–44). Wrong host path `/owner/billing/plan?paid=1` is backend-built.
- **Fix:** In `POST /api/owner/plan-checkout`, derive `origin` from request headers; pass `success_url: ${origin}/owner?billing_return=1&checkout_id={CHECKOUT_ID}` (placeholder substituted by backend) and `cancel_url: ${origin}/owner#owner-plan-upgrade`. Extend `backendPlanCheckout` JSON body. Align with mock (`mock-backend.ts` ~829).
- **Size:** **S**
- **Test:** `e2e/onboarding-yoco-billing.spec.ts` against mock; staging with real Yoco + backend A3.

---

## Suggested delivery order

1. **Backend A1 + Frontend B2** (launch with skipped photo).
2. **B8 + A3** (plan payment return).
3. **B1** (answer-review model docs/env; retest unlaunched).
4. **B3** (brand images regen + usage).
5. **B5, B4** (wizard + CSV).
6. **A2, B6** (storefront/cart).
7. **B7, cosmetic B6c/e, B4g**.

---

## E2E testing matrix (Vercel-like)

| Area | Command / flow |
|------|----------------|
| Onboarding launch | `e2e/onboarding-*.spec.ts`, unlaunched `site-config` fixture |
| Plan checkout | `e2e/onboarding-yoco-billing.spec.ts` |
| Storefront | `e2e/storefront-flows.spec.ts` on tenant with real `NEXT_PUBLIC_API_URL` |
| Answer review | `npm run test:answer-review` + manual with `AI_MODEL` set |
| Brand images | `src/lib/server/onboarding-brand-image-cursor.test.ts` + health route on preview deploy |
| CSV | Unit: `bulk-product-row.test.ts`, `products-csv` header test (add) |

Use **`MOCK_API=false`**, **`AI_USAGE_BACKEND=true`**, writable `.data` on preview (serverless persistence tests in `npm run test:serverless-persistence`).

---

## Could not fully verify

- Exact **Django** serializer lines for `Product.image`, cart serializers, and billing `success_url` builder (private backend; GitHub code search rate-limited).
- Commit **`7bc67e2`** on QA branch (not in remote history fetched here).
- Whether QA **403 `site_launched`** on answer-review was retested after model fix (expected until unlaunched environment).

---

## Open product decisions (needs owner)

1. Launch product without image: **backend optional** vs **frontend placeholder** (recommend optional + omit field).
2. Launch failure: **resume wizard on review step** vs **auto-delete partial products** (recommend resume + idempotent `productRefs`).
3. Hero H1: **tagline** vs **owner-written heading** when both exist.
4. CSV: auto-create categories vs require owner to seed categories first (recommend auto-create).