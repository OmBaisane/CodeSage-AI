# CodeSage AI

**AI-Powered Code Review & Project Intelligence Platform**

CodeSage AI helps developers manage projects, review source code, understand AI findings, and safely apply proposed fixes.

## 🌐 Live Application

- **Frontend:** https://code-sage-ai-psi.vercel.app/
- **Backend:** https://codesage-ai-api.onrender.com
- **GitHub:** https://github.com/OmBaisane/CodeSage-AI

---

## ✨ Features

- Project and source-file management
- ZIP archive uploads
- Integrated code editor with persistent sessions
- AI-powered code reviews and findings
- Review history, filtering, and comparisons
- AI-generated fixes with explicit approval
- SHA-256 integrity verification
- Account settings and administration

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| AI Integration | Groq API |
| Deployment | Vercel, Render, Neon |

---

## 📁 Project Structure

```text
CodeSage-AI/
├── docs/
├── server/
├── web/
├── CHANGELOG.md
└── README.md
```

---

## 🚀 Local Setup

### Requirements

- Node.js `22.22.3` (see `.nvmrc`)
- npm
- PostgreSQL
- Groq API key

Use `nvm use` when working with nvm.

### 1. Backend Setup

Open a terminal in the repository root:

```bash
cd server
npm install
```

Configure `server/.env` using `server/.env.example`.

Generate Prisma Client and apply database migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

Start the backend development server:

```bash
npm run start:dev
```

Backend: http://localhost:4000

### 2. Frontend Setup

Open another terminal from the repository root:

```bash
cd web
npm install
```

Configure `web/.env` using `web/.env.example`.

Set the required local environment variables:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Start the frontend development server:

```bash
npm run dev
```

Frontend: http://localhost:3000

---

## 🧪 Useful Commands

Run commands from their respective project directories.

### Backend

```bash
npm run build
npm run lint
npm run test
npm run test:e2e
```

### Frontend

```bash
npm run build
npm run lint
npx tsc --noEmit
```

---

## 🔐 Security

- HTTP-only authentication cookies
- Hashed session tokens
- Authentication and role-based access control
- Project ownership validation
- CORS and trusted-origin validation
- Upload and file-size restrictions
- Explicit approval for AI-generated fixes
- SHA-256 integrity checks and transactional updates

Never commit environment files, API keys, or database credentials.

---

## 📚 Documentation

- [API Reference](docs/API.md)
- [Architecture and Quality Notes](docs/PROJECT_AUDIT.md)
- [Changelog](CHANGELOG.md)

---

## 📦 Release

**Current Release:** `v1.0.0`

---

## 📜 License

**UNLICENSED — All rights reserved.**
