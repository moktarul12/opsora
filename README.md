# Opsora — AI Business Operating System

Pilot MVP for CCTV & security SMBs in Bengaluru.

**Tagline:** You focus on running your business. Your AI team takes care of growing it.

## Features

- **Free plan** signup by default
- **Settings → AI providers**: connect OpenAI, Anthropic Claude, Google Gemini, Groq, OpenRouter (BYOK, encrypted)
- Six core screens: Dashboard, Lead Centre, Marketing Studio, Unified Inbox, AI Workforce, Business Intelligence
- **Social HQ** + **Facebook studio** + **LinkedIn studio** (connect, approve/schedule, calendars, page setup, comment→lead, carousels)
- SecureVision CCTV demo seed (leads, inbox, campaigns, today’s plan)
- Demo AI fallback when no keys are connected
- Plan upgrades (stubbed Razorpay-ready)

## Quick start

```bash
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo login

- Email: `demo@opsora.app`
- Password: `demo1234`

Or create a new Free account and load SecureVision demo data during onboarding.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Prisma + SQLite
- Auth.js (NextAuth v5) credentials
- Multi-provider LLM router with demo fallback

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run db:seed` | Seed SecureVision demo tenant |
| `npx prisma studio` | Browse database |

## Phase 2 (stubbed in UI)

WhatsApp Business Cloud send, voice calling, live Meta publish after app review.
