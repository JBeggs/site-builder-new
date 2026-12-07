# Paid site reset (R500 once-off)

Site-builder owners who already launched can request a **site_reset** admin task. Platform admin approves payment, then the frontend executes the reset.

## Owner APIs (3pillars — required)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/v1/admin/tasks/request/` | `kind: "site_reset"`, `metadata: { fee_zar: 500, remove_products, company_slug, github_repo }` |
| GET | `/api/v1/admin/tasks/owner/?kind=site_reset` | Latest `site_reset` task for `X-Company-Id` (status + metadata) |

**Approval:** When Jody marks the task `done` and sets `metadata.approved: true`, site-builder `GET /api/onboarding/reset-status` runs the reset once (idempotent via `data/site-reset-log.json`).

## Site-builder proxies

- `POST /api/onboarding/reset-request` — owner JWT; blocks duplicate pending tasks
- `GET /api/onboarding/reset-status` — pending message or executes approved reset

## Reset behaviour

- Sets `site-config.json` `configured: false` (keeps `companyId`, `companySlug`, `billingPlanId`, account/plan/domain on backend)
- Clears onboarding draft; commits repo files when `GITHUB_TOKEN` set
- Deletes products via `DELETE /v1/products/{id}/` only when `remove_products: true`
- Does **not** delete company, auth, or admin auto-tasks

MOCK: `src/lib/server/site-reset-tasks.ts` + `mockApproveSiteReset()` in tests.