# CodeSage AI

AI-powered code review and project intelligence. Organize source files, run evidence-based reviews, inspect findings, and generate proposed fixes with explicit approval before any source file is changed.

## Live application

- **Frontend:** https://code-sage-ai-psi.vercel.app
- **Backend API:** https://codesage-ai-api.onrender.com

## Features

- Secure registration and cookie-based authentication
- Project and source-file management, including ZIP uploads
- Asynchronous multi-file AI code reviews
- Review summaries, severity/category intelligence, evidence, and deterministic validation
- AI Fix Assistant: issue explanation, impact analysis, actionable instructions, complete before/after previews, and explicit apply/reject controls
- Hash-checked, atomic fix application that prevents overwriting files changed since review
- Review history and admin dashboards, user management, and audit logs

## Technology stack

| Layer       | Technology                                       |
| ----------- | ------------------------------------------------ |
| Frontend    | Next.js, React, TypeScript, Tailwind CSS         |
| Backend     | NestJS, TypeScript                               |
| Database    | PostgreSQL                                       |
| ORM         | Prisma                                           |
| Validation  | Zod                                              |
| AI provider | Groq                                             |
| Testing     | Vitest                                           |
| Hosting     | Vercel (frontend), Render (API), Neon (database) |

## Project structure

```text
CodeSage-AI/
├── server/
│   ├── prisma/             # Prisma schema and migrations
│   ├── src/
│   │   ├── ai/             # AI provider, review and fix generation
│   │   ├── auth/           # Sessions, authentication and roles
│   │   ├── dashboard/      # User dashboard aggregation
│   │   ├── fixes/          # Proposal lifecycle and safe apply endpoint
│   │   ├── projects/       # Project and source-file management
│   │   └── reviews/        # Review jobs, history and findings
│   └── test/
├── web/
│   ├── public/             # Brand assets and metadata images
│   └── src/
│       ├── app/            # Next.js App Router routes and metadata
│       ├── components/     # Reusable UI and workspace modules
│       ├── hooks/
│       └── lib/            # API clients and domain types
├── docs/
│   └── API.md
└── README.md
```

## Prerequisites

- Node.js 22.22.3 or later on the 22.x line, Node.js 24.15.0 or later on the 24.x line, or Node.js 26 or later
- npm
- PostgreSQL database (or a Neon PostgreSQL database)
- Groq API key

## Getting started

### 1. Clone the repository

```powershell
git clone https://github.com/OmBaisane/CodeSage-AI.git
Set-Location CodeSage-AI
```

### 2. Configure and start the backend

```powershell
Set-Location server
npm install
Copy-Item .env.example .env
```

Configure `DATABASE_URL`, `WEB_ORIGIN`, `GROQ_API_KEY`, and the other required settings in `server/.env`. Then run:

```powershell
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

The API runs at `http://localhost:4000` by default.

### 3. Configure and start the frontend

In a second terminal, from the repository root:

```powershell
Set-Location web
npm install
Copy-Item .env.example .env
```

Set `NEXT_PUBLIC_API_URL=http://localhost:4000` in `web/.env`, then run:

```powershell
npm run dev
```

The frontend runs at `http://localhost:3000` by default.

## Environment variables

### Backend

| Variable                | Description                  |
| ----------------------- | ---------------------------- |
| `NODE_ENV`              | Application environment      |
| `PORT`                  | API port                     |
| `WEB_ORIGIN`            | Trusted frontend origin      |
| `DATABASE_URL`          | PostgreSQL connection string |
| `SESSION_TTL_HOURS`     | Session lifetime             |
| `AI_PROVIDER`           | AI provider (`groq`)         |
| `GROQ_API_KEY`          | Groq API key                 |
| `GROQ_MODEL`            | Groq model identifier        |
| `AI_MAX_RETRIES`        | Maximum provider retries     |
| `AI_REQUEST_TIMEOUT_MS` | Provider request timeout     |
| `AI_MAX_OUTPUT_TOKENS`  | Maximum AI output tokens     |

See `server/.env.example` for the authoritative backend template.

### Frontend

| Variable               | Description                                                          |
| ---------------------- | -------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | Backend API base URL                                                 |
| `NEXT_PUBLIC_SITE_URL` | Canonical public website origin used by metadata, robots and sitemap |

See `web/.env.example` for the frontend template.

## Useful commands

Run from `server/` or `web/` as appropriate.

| Command                     | Purpose                                  |
| --------------------------- | ---------------------------------------- |
| `npm run build`             | Production build                         |
| `npm run lint`              | Lint checks                              |
| `npm run test`              | Unit tests                               |
| `npm run test:e2e`          | Backend end-to-end tests                 |
| `npx prisma generate`       | Generate Prisma Client                   |
| `npx prisma migrate dev`    | Apply development migrations             |
| `npx prisma migrate deploy` | Apply committed migrations in production |

## API documentation

See [docs/API.md](docs/API.md) for authentication, project, review, AI Fix Assistant, and admin endpoints. The architecture, SEO, and security review is documented in [docs/PROJECT_AUDIT.md](docs/PROJECT_AUDIT.md).

## Deployment architecture

- Frontend: Vercel
- Backend API: Render
- PostgreSQL: Neon
- Source control: GitHub

## Security notes

- Session tokens are stored in HTTP-only cookies.
- Protected endpoints enforce authentication and project ownership.
- The API uses Helmet, CORS restrictions, origin validation, and request throttling.
- AI fix proposals are suggestions only; generation never modifies source files.
- Applying a fix requires explicit approval and a SHA-256 compare-and-swap check inside a serializable transaction.
- Never commit real API keys, database credentials, session secrets, or `.env` files.

## License

UNLICENSED. All rights reserved.
