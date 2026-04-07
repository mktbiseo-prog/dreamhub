# Dream Brain

AI-powered second brain for capturing, organizing, and connecting thoughts.

## Port
`dev`: 3003 / Vercel: dreamhub-brain.vercel.app

## Key Features
- Thought capture (text/voice), AI analysis, pattern discovery
- Topic clustering (BERTopic), emotion analysis, insight reports
- Neural graph visualization of thought connections

## Design
Read `DREAM_BRAIN_DESIGN_GUIDELINES.md` before any UI work.
Theme: Dark navy (#0A1628) with neon mint accents.

## API Routes
- `/api/thoughts` — CRUD for thoughts
- `/api/auth/[...nextauth]` — shared auth (re-exports from @dreamhub/auth)

## Event Bus
Publishes: thought_created, pattern_discovered, skill_signal, thought_insight
Subscribes: user_registered, user_updated, user_deleted
