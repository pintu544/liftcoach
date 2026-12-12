# LiftCoach AI

AI coach for Hevy: reads your workout history, detects plateaus,
computes next week's loads with deterministic rules, explains every
change, and writes the updated routine back into Hevy — only after
you confirm. Built for Hevy Labs (Best AI & Agents).

Demo is the landing page: 8 weeks of sample data, live AI adjust
flow, simulated write-back. Connect Hevy for the real thing.

Stack: Next.js (App Router, TypeScript) on Vercel, Neon Postgres,
one OpenAI-compatible LLM client (Nebius primary, FastRouter
fallback). Secrets in Doppler, synced to Vercel env.
