# CodeSage AI — Architecture and Quality Notes

Source baseline: the project snapshot at commit `84683ff0326ae551e25da782944e99694dc226fe` (December 2026), with the final quality-pass changes documented in this milestone.

## Architecture

### Frontend

- Next.js App Router routes live under `web/src/app/`.
- Shared UI and feature components live under `web/src/components/`.
- API access, authentication helpers, and domain types are centralized in `web/src/lib/`.
- Workspace and review behavior is separated into focused hooks and components.

### Backend

- NestJS modules are organized by domain: authentication, projects, AI, AI Assistant, reviews, dashboard, admin, and fixes.
- Prisma schema and ordered PostgreSQL migrations live under `server/prisma/`.
- AI provider access is centralized in `AiProviderService`; review and fix generation are separate services.
- The review worker processes queued jobs and requeues jobs left in `PROCESSING` for more than 30 minutes after an interrupted server process. Existing atomic job claiming prevents two workers from claiming the same queued job.

## AI Fix Assistant safety model

1. Findings and source files are resolved through the authenticated user's project and immutable review snapshot.
2. Snapshot content is SHA-256 verified before it is sent to the AI provider.
3. Proposal generation checks that the live project file still matches the review snapshot, including after AI generation.
4. Generation persists a `PENDING` proposal only; it does not modify the project file.
5. The UI shows the explanation, impact, instructions, change summary, and before/after file content.
6. Applying requires explicit confirmation and is blocked while the matching editor file has unsaved local changes.
7. The backend checks snapshot integrity and uses a SHA-256 compare-and-swap update in a serializable transaction.
8. Applied, rejected, and stale proposal states are persisted. A changed file is never silently overwritten.

## SEO and route handling

- The root layout defines the site title template, description, canonical origin, Open Graph metadata, Twitter metadata, and keywords.
- The landing page provides SoftwareApplication JSON-LD structured data.
- `robots.ts` publishes the sitemap and disallows private dashboard, project, admin, settings, login, and registration paths.
- `sitemap.ts` includes the public landing page only.
- Dashboard, project, admin, settings, and authentication routes use `noindex` and `nofollow` metadata.

## Security and reliability

- Authentication uses HTTP-only cookies and hashed session tokens.
- Passwords are hashed with Argon2id.
- Global authentication/role guards, CORS restrictions, Helmet, trusted-origin middleware, and request throttling are configured.
- Project operations validate ownership; fix proposal routes scope queries through the user's project and review snapshot.
- Source file paths, content, upload sizes, ZIP extraction, and project quotas have dedicated validation.
- AI fix proposals require explicit approval and verify source hashes before applying changes.
- Review jobs left processing for more than 30 minutes are returned to the queue and use the existing retry limit.

## Practical maintenance notes

- `DailyUsage` is currently a schema model without an active quota workflow. Keep it only if the planned daily usage feature is still intended; it is not required by the current user-facing features.
- A GitHub Actions workflow is configured to run backend and frontend quality checks on pushes and pull requests.
- Node.js `22.22.3` is pinned in `.nvmrc` and the CI workflow for consistent local and CI environments.

## Verification boundary

Automated checks can validate types, builds, lint rules, and unit tests. Production database connectivity, external Groq availability, browser cookie behavior, and live deployment health must still be verified against the configured services and real deployment environment.
