# 3pillars backend — commerce integration map

This site-builder storefront reuses **JBeggs/3pillars-backend** APIs where they exist today. Do not fake missing server behaviour in production; use `MOCK_API=true` locally until the gaps below are shipped.

## Reuse today (implemented in site-builder)

| Feature | Backend routes | Notes |
|--------|----------------|-------|
| Public products / categories | `GET /api/v1/public/<company_slug>/products/` | Already used |
| Public company SEO | `GET /api/v1/public/<company_slug>/company/seo/` | Available |
| Contact form | `GET/POST /api/v1/forms/public/<slug>/contact/` + `.../submit/` | AllowAny — wired to `/api/store/contact` |
| Owner leads | `GET /api/v1/form-submissions/` | JWT + `X-Company-Id` |
| Owner orders | `GET /api/v1/orders/` | JWT + `X-Company-Id` |
| Cart (session) | `POST /api/v1/carts/me/items/` etc. | **Requires auth today** — session logic exists for guests but ViewSet permissions block AllowAny |
| Create order | `POST /api/v1/orders/create-from-cart/` | Same auth requirement |
| Yoco checkout | `POST /api/v1/yoco/orders/{id}/yoco-checkout/` | Keys in `CompanyIntegrationSettings` / env on backend |
| Yoco webhook | `POST /api/v1/yoco-webhooks/webhooks/yoco/` | HMAC verified server-side |
| Courier Guy | `POST /api/v1/carts/me/shipping-quote/` + `pudo-shipments` + courier webhooks | Keys per company integration settings |
| Sales analytics | `GET /api/v1/analytics/` | Owner JWT |

## Required backend changes (not faked)

1. **Public storefront cart & checkout (guest)**  
   - Relax permissions (or add `public/storefront/` namespace) for: `carts/me`, add item, shipping quote, `orders/create-from-cart`, and guest Yoco checkout.  
   - Identify tenant via `X-Company-Slug` or `X-Company-Id` only (no JWT).  
   - Keep Django session cookie for guest `session_id` binding.

2. **PayFast**  
   - Model enums include `payfast` but there is **no** PayFast redirect/ITN view/service in `ecommerce/` (unlike Yoco).  
   - Add: merchant credentials in integration settings, redirect payload builder, ITN notify with signature validation (sandbox via settings), order `payment_status` update mirroring Yoco.

3. **`CreateOrderSerializer.payment_method`**  
   - Extend choices to include `payfast` (today only `yoco` \| `cash`; non-yoco cash path finalizes without gateway).

4. **Newsletter public subscribe**  
   - `massmail` is admin/CRM oriented. Add e.g. `POST /api/v1/newsletter/public/<slug>/subscribe/` storing opt-ins per company (or Brevo sync server-side).

5. **PayFast ITN from site-builder (optional bridge)**  
   - Site-builder can verify ITN signatures at `/api/store/payfast/notify` when keys are in env, but **marking orders paid** should call a backend endpoint (not implemented). Forward ITN to backend once available.

## Site-builder flags

| Env | Purpose |
|-----|---------|
| `MOCK_API` / `NEXT_PUBLIC_MOCK_API` | Local cart, orders, leads without backend |
| `STORE_USE_BACKEND_CART=true` | Use real cart/order APIs when public guest API is live |
| `PAYFAST_*` | Server-only PayFast redirect + ITN (until backend owns PayFast) |
| `YOCO_*` | Prefer backend integration settings; optional direct env on backend |
| `RESEND_API_KEY` | Optional lead email notifications |
| `NEXT_PUBLIC_GA_ID` | Google Analytics |
| `BREVO_*` / `MAILCHIMP_*` | Free-tier newsletter providers |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs (sitemap, PayFast return URLs) |

## AI allowances & credits

Plans/pack **prices and monthly limits** are defined in site-builder [`src/config/ai-allowances.ts`](../src/config/ai-allowances.ts). **Usage counters** live on the company in 3pillars when `AI_USAGE_BACKEND=true` (set on the site-builder host).

### Company fields (3pillars)

| Field | Type | Purpose |
|-------|------|---------|
| `ai_plan_id` | `free` \| `start` \| `grow` \| `business` | Monthly allowance tier |
| `ai_period_key` | `YYYY-MM` | UTC month boundary for reset |
| `ai_monthly_used` | int | Edits consumed this period |
| `ai_credit_balance` | int | Top-up credits (non-expiring) |

JSON responses may use snake_case (`ai_plan_id`, …) or aliases (`plan_id`, `monthly_used`) — site-builder accepts both.

### APIs (owner JWT + `X-Company-Id`)

#### `GET /api/v1/companies/me/ai-usage/`

200 body (wrapper ok):

```json
{
  "success": true,
  "data": {
    "ai_plan_id": "free",
    "ai_period_key": "2026-12",
    "ai_monthly_used": 2,
    "ai_credit_balance": 50,
    "monthly_limit": 10
  }
}
```

#### `POST /api/v1/companies/me/ai-usage/consume/`

Request:

```json
{ "source": "owner_assistant|owner_apply|onboarding", "idempotency_key": "optional-uuid" }
```

200 — must include **`consumption_id`** (uuid) plus updated usage fields:

```json
{
  "success": true,
  "data": {
    "consumption_id": "550e8400-e29b-41d4-a716-446655440000",
    "ai_plan_id": "free",
    "ai_period_key": "2026-12",
    "ai_monthly_used": 3,
    "ai_credit_balance": 50
  }
}
```

402 — `error.code` **`AI_ALLOWANCE_EXCEEDED`** and usage snapshot in `data` or `usage`:

```json
{
  "success": false,
  "error": { "code": "AI_ALLOWANCE_EXCEEDED", "message": "…" },
  "data": { "ai_monthly_used": 10, "ai_credit_balance": 0, "ai_plan_id": "free", … }
}
```

Site-builder calls **consume immediately before Gemini** and expects a refund path on failure.

#### `POST /api/v1/companies/me/ai-usage/refund/`

Request: `{ "consumption_id": "<uuid from consume>" }` — idempotent; restores one edit (reverse monthly-then-credits rule). 404 if unknown id is ok.

#### `POST /api/v1/billing/ai-credits/checkout/`

Request:

```json
{
  "pack_id": "credits_100",
  "payment_method": "cash|payfast|yoco",
  "success_url": "https://…",
  "cancel_url": "https://…"
}
```

`pack_id` values must match site-builder `AI_CREDIT_PACKS` ids. Response:

- `completed: true` + `credits_added` (cash/dev), or
- `completed: false` + `payfast_form` / `yoco_checkout_url` + `pending_credits` — webhook completes balance.

(Optional) `POST /api/v1/billing/ai-plan/checkout/` for plan upgrades.

### Site-builder behaviour

| `AI_USAGE_BACKEND` | `MOCK_API` | Storage |
|--------------------|------------|---------|
| `false` | any | `data/ai-usage.json` / mock memory |
| `true` | `false` | 3pillars endpoints above |
| `true` | `true` | mock memory (tests/screenshots) |

**Onboarding** before a company exists: still metered locally via `session:…` cookie (not backend).

### Metering order

1. Reserve via **consume** (before Gemini).
2. On Gemini/apply failure → **refund** with `consumption_id`.
3. On onboarding scripted fallback (`usedAi: false`) → refund.

## Courier Guy

When `commerce.courierGuyRates` is enabled in owner settings, checkout shows a note and will call backend quote endpoints once public cart sessions work. Waybills remain backend-owned (`pudo-shipments`, courier webhooks).