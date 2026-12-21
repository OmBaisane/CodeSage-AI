# Changelog

All notable changes to CodeSage AI are documented here.

## [Unreleased] - Final quality milestone

### Fixed

- Persist the required full name during account registration and cover validation/persistence with tests.
- Recover review jobs left in `PROCESSING` for more than 30 minutes after an interrupted worker process.
- Mark the Settings route as non-indexable and include it in the private-route robots exclusions.
- Synchronize API and architecture documentation with the implemented routes and current source baseline.

### Improved

- Add GitHub Actions checks for backend and frontend linting, tests, type checking, Prisma generation, and production builds.
- Pin the supported Node.js version for consistent local and CI builds.

## [1.0.0] - 2026-12-18

### Added

- AI-powered code review and project analysis.
- AI Project Assistant with persistent conversations.
- Review History with filtering, insights and comparison.
- AI-generated code fix proposals.
- Project workspace with integrated code editor.
- Editor session persistence across refreshes.
- Account settings and administration dashboard.

### Improved

- Workspace navigation and responsive UX.
- Project file management and validation.
- Review pagination and input validation.
- Authentication and session management.
- Admin authorization and audit logging.

### Security

- Hardened API request validation.
- Added request origin protection and CORS configuration.
- Improved ZIP archive validation and upload limits.
- Updated vulnerable dependencies.
- Production dependency audits report zero vulnerabilities.

### Production

- Frontend deployed on Vercel.
- Backend deployed on Render.
- PostgreSQL production migrations verified.
- Production frontend/backend connectivity and CORS verified.
