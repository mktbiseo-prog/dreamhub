# Auth Package (@dreamhub/auth)

## Architecture
- Shared "Dream ID" — one account = access to all Dream Hub services
- Auth.js (NextAuth v5 beta) with JWT session strategy
- No PrismaAdapter — manual DB ops in callbacks to avoid silent errors
- Social login: Google only (Apple/Kakao NOT configured)
- Email + password as fallback (auto-creates user on first sign-in)

## Environment Variables Required
- `AUTH_SECRET` — random string for signing JWTs (generate with `openssl rand -base64 32`)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — from Google Cloud Console
- `DATABASE_URL` — PostgreSQL connection string (without this, runs in demo mode)

## Key Design Decisions
- `isDbAvailable()` is a function (not constant) to handle Vercel cold starts
- Google OAuth `signIn` callback returns `true` even on DB error (prevents AccessDenied)
- All apps share identical `[...nextauth]/route.ts` that re-exports from this package

## Redirect URIs (Google Cloud Console)
- `https://dreamhub-brain.vercel.app/api/auth/callback/google`
- `https://dreamhub-planner.vercel.app/api/auth/callback/google`
- `https://dreamhub-place.vercel.app/api/auth/callback/google`
- `https://dreamhub-store.vercel.app/api/auth/callback/google`
