## Core Features (V1)

- User registration and authentication
- Project and source file management
- JavaScript and TypeScript code reviews
- Multi-file and ZIP uploads
- AI-powered code analysis
- Deterministic validation results
- Review history and reports
- Usage limits and review job management

## Project Structure

```text
CodeSage-AI/
├── web/                 # Next.js frontend
├── server/              # NestJS backend
├── .gitignore
└── README.md


Prerequisites
- Node.js
- npm
- PostgreSQL
Local Development
1. Clone the repository
git clone YOUR_REPOSITORY_URL
cd CodeSage-AI


2. Frontend setup
cd web
npm install
npm run dev


Frontend: http://localhost:3000
3. Backend setup
In a separate terminal:
cd server
npm install


Configure server/.env using server/.env.example.

Run database migrations:
npx prisma migrate dev
npx prisma generate


Start the backend:
npm run start:dev


Environment Variables
- server/.env.example contains the backend environment template.
- Keep actual .env files private.
- Never commit API keys, database passwords, or other secrets.

Development Principles
- Never execute submitted source code.
- Never modify user source files automatically.
- Keep AI analysis separate from deterministic validation.
- Enforce project ownership and secure file handling.
- Preserve immutable review snapshots.
- Report uncertain findings honestly.

License
UNLICENSED — Private project. All rights reserved.
'@ | Set-Content -Path .\README.md -Encoding utf8

```
