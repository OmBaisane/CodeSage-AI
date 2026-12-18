# CodeSage AI — Backend

NestJS REST API for the CodeSage AI platform.

## Stack

- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- Groq AI API

## Setup

1. Install dependencies:

    npm install

2. Configure environment:

    Copy `.env.example` to `.env` and configure the required values.

3. Generate Prisma client:

    npx prisma generate

4. Apply database migrations:

    npx prisma migrate dev

5. Start development server:

    npm run start:dev

API: http://localhost:4000

## Commands

    npm run build
    npm run lint
    npm run test
    npm run test:e2e

## Documentation

See `../docs/API.md` for API endpoints and integration details.
