# site-builder-new

Self-updating company website on **Next.js App Router + TypeScript + Tailwind**, deployed on a **single Vercel project** linked to this repo’s `main` branch. The app **never** creates Vercel projects or new GitHub repositories—it only commits to `GITHUB_REPO`.

## Modes

| Mode | When | Home page |
|------|------|-----------|
| **Onboarding** | No `site-config.json`, or `"configured": false` | AI chat wizard (summary panel, review, launch) |
| **Site** | Valid `site-config.json` with `"configured": true` | Public storefront (home, shop, product, about, contact) |

Owners can sign in at `/owner` to edit and redeploy (same GitHub commit flow).

## Vercel environment variables

Set these on the **one** Vercel project Jody links to this repo:

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | `https://3pillars.pythonanywhere.com/api` |
| `GITHUB_TOKEN` | Yes (prod) | PAT with **Contents: Read and write** on `JBeggs/site-builder-new` only |
| `GITHUB_REPO` | Yes | `JBeggs/site-builder-new` |
| `AI_API_KEY` | No | OpenAI-compatible API key for server-side onboarding chat |
| `AI_BASE_URL` | No | Default `https://api.openai.com/v1` |
| `AI_MODEL` | No | Default `gpt-4o-mini` |
| `ONBOARDING_SECRET` | No | If set, first-time `/api/onboarding/confirm` requires header `X-Onboarding-Secret` |
| `SITE_BUILDER_REGISTRATION_SECRET` | No (recommended prod) | Server-only; sent as `X-Site-Builder-Secret` on register. Must match `SITE_BUILDER_REGISTRATION_SECRET` on the 3pillars backend for auto-approve + email verify |
| `MOCK_API` | No | `true` — mock 3pillars backend (local QA) |
| `NEXT_PUBLIC_MOCK_API` | No | `true` — mock public product lists in the browser |

**GitHub token scopes:** classic PAT needs `repo` (or fine-grained: **Contents** read/write on this repository). Do **not** grant Vercel API tokens to this app.

## Local development

```bash
cp .env.example .env.local
npm install
npm run dev
```

## QA screenshots (mock API)

```bash
MOCK_API=true NEXT_PUBLIC_MOCK_API=true npm run dev
# separate terminal:
node scripts/onboarding-screenshots.mjs
```

Screenshots are written to `/opt/cursor/artifacts/` when run on Cloud Agent.

## Publish flow

1. Chat fills typed onboarding state (`/api/onboarding/chat` — AI or scripted fallback).
2. **Launch** calls `/api/onboarding/confirm`: register/login → PATCH company → media → category + products → commit `site-config.json` (+ `content/about.md`) via branch → merge to `main`.
3. Vercel auto-deploys; UI polls `/api/site-version?version=…` until live.

## Security

- Secrets stay server-side.
- Confirm/publish allowed when the site is unconfigured, for authenticated owner (matching `companyId`), or with `ONBOARDING_SECRET`.
- Config is Zod-validated before commit.

## Scripts

- `npm run build` / `npm run lint`
- `node scripts/onboarding-screenshots.mjs`