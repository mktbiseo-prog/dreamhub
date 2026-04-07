# Dream Store

Story-driven marketplace — support someone's dream, not just buy a product.

## Port
`dev`: 3002 / Vercel: dreamhub-store.vercel.app

## Key Features
- Dream stories with milestones, products tied to dreams
- Stripe payments, escrow system, buyer protection
- Community voting, weekly dream features

## Design
Read `DREAM_STORE_DESIGN_GUIDELINES.md` before any UI work.
Theme: Warm amber accents, supports dark mode from Day 1.

## Event Bus
Publishes: purchase_verified, story_created
Subscribes: user_registered, user_updated, user_deleted
