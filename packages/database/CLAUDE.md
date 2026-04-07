# Database Package (@dreamhub/database)

## Schema
- PostgreSQL + Prisma ORM
- Schema at `prisma/schema.prisma`
- Binary targets: native, rhel-openssl-3.0.x, debian-openssl-1.1.x, debian-openssl-3.0.x

## Key Models
- `User` (Dream ID), `Account`, `Session` — shared auth
- `Thought`, `ThoughtConnection`, `InsightReport` — Dream Brain
- `PlannerSession`, `PlannerCoachLog` — Dream Planner
- `DreamProfile`, `Match`, `DreamTeam` — Dream Place
- `DreamStory`, `Product`, `Order` — Dream Store
- `DreamDna`, `TrustSignal`, `CafeVisit` — cross-service

## Build
Each app runs `prisma generate` in its build script for Vercel compatibility.
