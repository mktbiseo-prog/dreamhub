# Dream Place

Dream team matching platform — find complementary co-dreamers worldwide.

## Port
`dev`: 3004 / Vercel: dreamhub-place.vercel.app

## Key Features
- Dream profile onboarding, AI-powered matching (Gale-Shapley)
- Team formation, trial projects, chat system
- Cafe doorbell system, trust scoring

## Design
Read `DREAM_PLACE_DESIGN_GUIDELINES.md` before any UI work.
Theme: Purple primary with dark gradient backgrounds.

## Auth Notes
- Only Google OAuth is configured (Apple/Kakao buttons removed)
- No logout button yet (known issue)

## Event Bus
Publishes: match_created, doorbell_rung
Subscribes: doorbell_rung, purchase_verified, stage_changed
