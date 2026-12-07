# News / magazine backend API (3pillars)

Site-builder uses existing `/news/*` routes where present and **MOCK_API** in-process storage otherwise. Do **not** change the backend repo from site-builder.

## Used today (partial)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/news/categories/` | List sections |
| POST | `/news/categories/` | Create section (slug, name, color) |
| GET | `/news/articles/?status=published` | Public published list |
| GET | `/news/articles/` | Owner list (auth + `X-Company-Id`) |
| POST | `/news/articles/` | Create article |
| PATCH | `/news/articles/{id}/` | Update article |
| POST | `/news/media/` | Hero image upload |

## Needed for parity with Riverside Herald (not wired yet)

| Method | Path | Fields / notes |
|--------|------|----------------|
| PATCH | `/news/articles/{id}/` | `scheduled_at`, `is_breaking_news`, `is_featured`, `tags[]`, `author_name`, `hero_media_id` |
| GET | `/news/articles/{slug}/` | Public detail by slug (optional — list filter works today) |
| GET | `/news/authors/` | Editor profiles for author pages |
| POST | `/news/authors/` | Create editor profile |
| GET | `/news/articles/search?q=` | Server-side search |
| POST | `/news/articles/{id}/publish/` | Explicit publish + `published_at` |
| GET | `/v1/ai-usage/` | Include `news` plan in plan enum + checkout |

Mock implementations live in `src/lib/server/news-backend.ts`.