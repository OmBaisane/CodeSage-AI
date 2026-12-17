# CodeSage AI — Architecture and SEO Audit

Audit baseline: the uploaded `main` source snapshot at commit `eaaed67968e8c31ff4620aaaf57ea3064a5fdccd`.

## Architecture

### Frontend

- Next.js App Router routes live under `web/src/app/`.
- Shared UI lives under `web/src/components/`; project workspace UI is split into focused components.
- API access and domain types are centralized in `web/src/lib/`.
- Review polling is isolated in a hook; review score/category calculations are isolated in review result utilities.
- The AI Fix Assistant is embedded at finding level in the existing project workspace rather than introducing a second workspace route.

### Backend

- NestJS modules are organized by domain: authentication, projects, AI, reviews, dashboard, admin, and fixes.
- Prisma schema and ordered PostgreSQL migrations live under `server/prisma/`.
- AI provider access is centralized in `AiProviderService`; review and fix generation are separate domain services.
- The Fixes module depends on the shared AI and Projects modules and uses the globally registered Prisma service.

## AI Fix Assistant safety model

1. A finding and its source are resolved through the authenticated user's project and the immutable review snapshot.
2. Snapshot content is SHA-256 verified before it is sent to the AI provider.
3. Proposal generation checks that the live project file still matches the review snapshot, and checks again after AI generation.
4. Generation persists a `PENDING` proposal only; it does not modify the project file.
5. The UI shows explanation, impact, instructions, change summary, and complete before/after file content.
6. Applying requires a separate confirmation action and is blocked while the matching editor file has unsaved local changes.
7. The backend checks the immutable snapshot and uses a SHA-256 compare-and-swap update in a serializable transaction. Project file-count and size constraints remain enforced.
8. Applied, rejected, and stale proposal states are persisted. A changed file is never silently overwritten.

Complete-file proposals are limited to 24,000 source characters to reduce the risk of truncated AI output. Proposal generation is rate-limited to five requests per minute.

## SEO and public/private route handling

- The root layout defines the site title template, description, canonical origin, Open Graph metadata, Twitter card metadata, keywords, and the 1200×630 Open Graph image.
- The landing page provides SoftwareApplication JSON-LD structured data.
- `robots.ts` uses `NEXT_PUBLIC_SITE_URL`, publishes the sitemap location, and disallows private dashboard, project, admin, login, and registration paths.
- `sitemap.ts` includes the public landing page only.
- Dashboard, project, admin, and authentication route layouts set `noindex` and `nofollow` metadata.
- `NEXT_PUBLIC_SITE_URL` is documented in `web/.env.example`.

## Security and reliability review

- Authentication is cookie-based with HTTP-only sessions and hashed session tokens.
- Global authentication/role guards, CORS restrictions, Helmet, trusted-origin middleware, and request throttling are present.
- Project operations check user ownership; fix proposal routes repeat project ownership checks and scope finding/proposal queries through the project's review snapshot.
- Source file paths, content, upload sizes, ZIP extraction, and project quotas have dedicated validation utilities.
- JSON request body limits are set to 2 MB so the documented 1 MB pasted-file limit can be reached with JSON overhead.
- AI proposal generation and review creation have tighter route-level rate limits than the global default.

## Follow-up items identified

- `DailyUsage` exists in the Prisma schema but is not currently referenced by application services; enforce or remove it when product-level daily AI quotas are introduced.
- No GitHub Actions workflow was present in the uploaded snapshot. Add CI for Prisma generation, backend/frontend tests, lint, and production builds before relying on automated release gates.
- Apply the new migration to the development database, regenerate Prisma Client, and run the complete backend/frontend verification suites before deployment.
- Consider adding a dedicated diff renderer and automated validation of proposed code in a sandbox in a later iteration. Human approval and hash checks remain mandatory in the current flow.
