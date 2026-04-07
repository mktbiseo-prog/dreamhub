# Dream Hub — Global Rules

## Language & Market
All UI text MUST be in English. Global product. i18n (next-intl) from Day 1.
All code comments, variable names, commit messages in English.

## Tech Stack
Next.js 15 + React 19 + TypeScript, Tailwind CSS + shadcn/ui, PostgreSQL + Prisma ORM, Auth.js (NextAuth v5) shared "Dream ID", pnpm monorepo with Turborepo.

## DO NOT
- Never commit `.env` files or use `any` type
- Never bypass auth checks or expose API keys in client code
- Never use CSS-in-JS or install unnecessary dependencies

## Sub-Manuals (read when working on each area)
- UI/UX per service: `apps/dream-*/DREAM_*_DESIGN_GUIDELINES.md` — **design guideline takes precedence over all other files**
- Per-app rules: `apps/dream-*/CLAUDE.md`
- Cross-service algorithms: `docs/dream_hub_unified_algorithmic_blueprint.md`
- Auth system: `packages/auth/CLAUDE.md`
- Database schema: `packages/database/CLAUDE.md`
