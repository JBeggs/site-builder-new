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

## Courier Guy

When `commerce.courierGuyRates` is enabled in owner settings, checkout shows a note and will call backend quote endpoints once public cart sessions work. Waybills remain backend-owned (`pudo-shipments`, courier webhooks).