# Dream Planner

Interactive dream planning tool with 20 activities across 4 parts.

## Port
`dev`: 3001 / Vercel: dreamhub-planner.vercel.app

## Key Features
- Age-gated landing page, 4-part journey (20 activities)
- AI coach (GPT-4o-mini), grit score tracking
- 3D life calendar, progress dashboard

## Design
Read `DREAM_PLANNER_DESIGN_GUIDELINES.md` before any UI work.
Theme: Orange primary (#FF6B35).

## Event Bus
Publishes: stage_changed, activity_completed
Subscribes: user_registered, user_updated, user_deleted
