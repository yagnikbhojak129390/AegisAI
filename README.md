# AegisAI - Recruitment Integrity Shield

AegisAI is an AI-powered technical recruitment fraud detection and intelligent ATS layer. It treats hiring as one continuous verification pipeline, cross-referencing resumes, GitHub activity, and coding tests into a single explainable Candidate Trust Score.

## Project Structure

- `/src` - Frontend React application using Vite, Tailwind CSS, and Recharts.
- `/server` - Backend Node.js + Express API handling parsing, AI model interactions, and SQLite storage.
- `server.ts` - Main entry point for the backend API and frontend serving in production.

## Environment Variables

Copy `.env.example` to `.env` and fill in the required values:

```bash
cp .env.example .env
```

Required variables:
- `GEMINI_API_KEY` - Google Gemini API Key for AI-powered verification engines.
- `GITHUB_TOKEN` - (Optional but recommended) GitHub Personal Access Token to avoid rate limits during portfolio verification.
- `DATABASE_URL` - (Optional) Connection string for the database (e.g. `sqlite:///./aegis.db` or PostgreSQL connection string).

## Setup & Local Development

1. Install dependencies:
```bash
npm install
```

2. Start the development server (runs both frontend Vite and backend Express on port 3000):
```bash
npm run dev
```

3. Open `http://localhost:3000` in your browser.

## Deployment

This repository is configured to be deployed as a full-stack Node.js application, or split between Vercel (Frontend) and Render (Backend).

### Unified Deployment (e.g., Google Cloud Run, Railway)
Run the build script to compile both the frontend SPA and the backend CommonJS server:
```bash
npm run build
npm start
```

### Note on Databases
For local development, AegisAI uses an in-memory or SQLite JSON-backed store for speed and simplicity. For production on ephemeral filesystems like Render's free tier, you should configure `DATABASE_URL` to point to a managed PostgreSQL database. (Note: The current MVP implementation uses a custom Node.js JSON-backed database `server/db.ts` for rapid prototyping. For production SQL, integrate Prisma or Drizzle ORM).

## Core Engines
1. **Semantic Skill Verification Engine** - Matches claimed resume skills to external evidence.
2. **Portfolio Authenticity Layer** - Audits GitHub commit history and repository metadata.
3. **Submission Behaviour Engine** - Analyzes coding test performance and originality.
4. **Temporal Plausibility Check** - Cross-references claimed experience dates against a curated technology-release-date dataset.
