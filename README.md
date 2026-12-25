# CodeSage AI

**AI-Powered Code Review & Project Intelligence Platform**

CodeSage AI helps developers manage projects, review source code, understand AI findings, and safely apply proposed fixes.

It combines AI-powered code analysis with controlled fix approval, project management, and source integrity verification.

## 🌐 Live Application

- **Frontend:** https://code-sage-ai-psi.vercel.app/
- **Backend:** https://codesage-ai-api.onrender.com
- **GitHub Repository:** https://github.com/OmBaisane/CodeSage-AI

## ✨ Features

### Project & Source Management
- Project and source-file management.
- ZIP archive uploads.
- Integrated code editor.
- Persistent editing sessions.

### AI-Powered Code Review
- AI-powered source-code reviews.
- Structured review findings.
- Review history and filtering.
- Review comparisons.

### AI-Generated Fixes
- AI-generated code-fix proposals.
- Explicit approval before applying proposed fixes.
- SHA-256 integrity verification.
- Controlled updates to source files.

### Account & Administration
- Account settings.
- Authentication and access control.
- Administrative capabilities.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| AI Integration | Groq API |
| Deployment | Vercel, Render, Neon |

## 🏗️ Architecture

```text id="csa9w1"
             Next.js Frontend
              React + TypeScript
                     |
                     | API Requests
                     |
                     v
              NestJS Backend
                 TypeScript
                     |
              Prisma ORM
                     |
                     v
                PostgreSQL
                     |
                     |
                Groq API
             AI Integration
```

## 📁 Project Structure

```text id="csa9w2"
CodeSage-AI/
├── docs/
├── server/
├── web/
├── CHANGELOG.md
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js `22.22.3` (see `.nvmrc`).
- npm.
- PostgreSQL.
- Groq API key.

If you use nvm, select the project Node.js version:

```bash id="csa9w3"
nvm use
```

### 1. Set Up the Backend

Open a terminal in the repository root:

```bash id="csa9w4"
cd server
npm install
```

Configure `server/.env` using `server/.env.example`.

Generate Prisma Client and apply database migrations:

```bash id="csa9w5"
npx prisma generate
npx prisma migrate dev
```

Start the backend development server:

```bash id="csa9w6"
npm run start:dev
```

Backend: http://localhost:4000

### 2. Set Up the Frontend

Open a second terminal from the repository root:

```bash id="csa9w7"
cd web
npm install
```

Configure `web/.env` using `web/.env.example`.

Typical local configuration:

```env id="csa9w8"
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Start the frontend development server:

```bash id="csa9w9"
npm run dev
```

Frontend: http://localhost:3000

**Important:** Run the frontend and backend in separate terminals. Use the actual environment examples as the source of truth and never commit secrets or environment files.

## ⚙️ Available Scripts

Run commands from their respective project directories.

### Backend

```bash id="csa9w10"
npm run build
npm run lint
npm run test
npm run test:e2e
```

### Frontend

```bash id="csa9w11"
npm run build
npm run lint
npx tsc --noEmit
```

## 🔐 Security Considerations

- HTTP-only authentication cookies.
- Hashed session tokens.
- Authentication and role-based access control.
- Project ownership validation.
- CORS and trusted-origin validation.
- Upload and file-size restrictions.
- Explicit approval for AI-generated fixes.
- SHA-256 integrity checks and transactional updates.

Never commit environment files, API keys, database credentials, or other private configuration.

## 📚 Documentation

- [API Reference](docs/API.md)
- [Architecture and Quality Notes](docs/PROJECT_AUDIT.md)
- [Changelog](CHANGELOG.md)

## 📌 Project Status

**Current Release: `v1.0.0`**

The project is organized around AI-powered code reviews, project intelligence, and controlled application of proposed fixes.

## 📜 License

**UNLICENSED — All rights reserved.**

This repository is not open source. No permission is granted to copy, modify, distribute, or reuse the project without explicit authorization.
