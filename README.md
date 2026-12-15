# CodeSage AI

AI-powered code review and project management platform. Upload your code, organize projects, and get AI-assisted code reviews with actionable feedback.

## Live Application

- **Frontend:** https://code-sage-ai-psi.vercel.app
- **Backend API:** https://codesage-ai-api.onrender.com

## Features

- User registration and secure login
- Cookie-based session authentication
- Project creation, editing, and deletion
- File upload, editing, and management
- ZIP project uploads
- Asynchronous AI-powered code reviews
- Review history and detailed review results
- Admin dashboard and user management
- User roles and account status management
- Admin audit logs
- Production-ready security and CORS configuration

## Technology Stack

| Layer            | Technology                 |
| ---------------- | -------------------------- |
| Frontend         | Next.js, React, TypeScript |
| Styling          | Tailwind CSS               |
| Backend          | NestJS, TypeScript         |
| Database         | PostgreSQL                 |
| ORM              | Prisma                     |
| Validation       | Zod                        |
| AI Provider      | Groq                       |
| Testing          | Vitest                     |
| Frontend Hosting | Vercel                     |
| Backend Hosting  | Render                     |
| Database Hosting | Neon                       |
| Version Control  | Git and GitHub             |

## Project Structure

```text
CodeSage-AI/
├── server/
│   ├── prisma/
│   ├── src/
│   ├── test/
│   ├── .env.example
│   └── package.json
├── web/
│   ├── src/
│   ├── public/
│   ├── .env.example
│   └── package.json
├── docs/
│   └── API.md
├── .gitignore
└── README.md

Prerequisites
Install the following before starting:
- Node.js 24 or later
- npm
- Git
- PostgreSQL database (or a Neon database)
- Groq API key
Getting Started
1. Clone the repository
git clone https://github.com/OmBaisane/CodeSage-AI.git
cd CodeSage-AI

2. Backend setup
cd server
npm install

Create your local environment file:
Copy-Item .env.example .env

Configure the required environment variables in server/.env.

Generate the Prisma client:
npx prisma generate

Apply database migrations:
npx prisma migrate dev

Start the backend development server:
npm run start:dev

Backend runs at:

http://localhost:4000
3. Frontend setup
Open another terminal at the project root:
cd web
npm install

Create the frontend environment file:
Copy-Item .env.example .env

Configure:
NEXT_PUBLIC_API_URL=http://localhost:4000

Start the frontend:
npm run dev

Frontend runs at:

http://localhost:3000
Environment Variables
Backend
Variable    Description
NODE_ENV    Application environment
PORT    Backend server port
WEB_ORIGIN    Trusted frontend origin
DATABASE_URL    PostgreSQL connection string
SESSION_TTL_HOURS    Session lifetime in hours
AI_PROVIDER    AI provider name
GROQ_API_KEY    Groq API key
GROQ_MODEL    Groq model identifier
AI_MAX_RETRIES    Maximum AI request retries
AI_REQUEST_TIMEOUT_MS    AI request timeout
AI_MAX_OUTPUT_TOKENS    Maximum AI output tokens


See server/.env.example for the configuration template.
Frontend
Variable    Description
NEXT_PUBLIC_API_URL    Backend API base URL


See web/.env.example for the configuration template.

Never commit real API keys, database credentials, session secrets, or .env files.
Available Scripts
Backend
Run these commands from the server directory.
Command    Description
npm run start:dev    Start development server
npm run build    Build backend
npm run start:prod    Start production server
npm run lint    Run lint checks
npm run test    Run unit tests
npm run test:watch    Run tests in watch mode
npm run test:cov    Run tests with coverage
npm run test:e2e    Run end-to-end tests
npx prisma generate    Generate Prisma client
npx prisma migrate dev    Apply development migrations
npx prisma migrate deploy    Apply production migrations


Frontend
Run these commands from the web directory.
Command    Description
npm run dev    Start development server
npm run build    Build frontend
npm run start    Start production server
npm run lint    Run lint checks
npm run test    Run frontend tests
npm run test:watch    Run tests in watch mode


API Documentation
Detailed API endpoint documentation is available here:

[API Reference](docs/API.md)
Deployment Architecture
CodeSage AI uses the following production architecture:
- Frontend: Vercel
- Backend: Render
- Database: Neon PostgreSQL
- Source Control: GitHub
Production URLs:
- Frontend: https://code-sage-ai-psi.vercel.app
- Backend: https://codesage-ai-api.onrender.com
Security
- HTTP-only session cookies
- Secure production cookie configuration
- Origin validation and CORS protection
- Password validation
- Protected routes and role-based authorization
- Input validation
- Environment-based secrets management
License
UNLICENSED. All rights reserved.
```
