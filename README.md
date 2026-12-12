# LiftCoach AI — for Hevy

**Live demo: https://liftcoach-gamma.vercel.app** (no sign-in; sample data)

An AI coach for [Hevy](https://www.hevyapp.com/) that reads 8 weeks of
your training, detects plateaus, computes next week's loads with
deterministic rules, explains every change, and writes the updated
routine back into Hevy — only after you confirm.

Built for **Hevy Labs**, category **Best AI & Agents**: AI beyond a
chat with Hevy connected — reasoning visible, user in control of
every write.

## How it works

1. **Rules decide the loads.** Double progression, plateau
   hold-then-deload, regression, missed-week repeat, plate rounding
   (2.5 kg), swapped-exercise load derivation. The AI never invents
   a weight or rep count; numbers in its explanations are injected
   from code.
2. **Reasoning you can audit.** Every proposed change shows the data
   seen, the rule applied, and the exact before/after diff.
3. **Adjustment agent.** Ask for a swap ("my shoulder hurts, swap
   overhead press"), a time limit, an equipment limit, or a deload.
   The agent uses tools (`get_history`, `search_templates`,
   `check_rules`) with a visible step log; invalid proposals are
   rejected by rule validation.
4. **You confirm every write.** Before/after diff, stale-write guard
   (re-fetch and abort if the routine changed), snapshot of the
   previous version, one-action undo, update-in-place preserving
   supersets, notes, rest timers, set types and RPE.
5. **Cold start.** Fewer than 3 sessions → starter plan from routines
   alone; no routines → one starter routine, created only on explicit
   confirm. A new user reaches a real diff in about two minutes.
6. **Shareable coach report.** Read-only weekly report link with a
   social preview image.

The landing page is the demo: 8 weeks of sample data (progress,
plateau, missed week), live AI adjust flow, simulated write-back —
same data interface as real Hevy data. Connect Hevy for your real plan.

## Stack

- Next.js (App Router, TypeScript), single app on Vercel
- Neon Postgres (tokens AES-256-GCM encrypted at rest, plans,
  snapshots, share reports; tables prefixed `liftcoach_`)
- One OpenAI-compatible LLM client configured by env: Nebius
  primary, FastRouter fallback, Gemini in development
- Hevy OAuth (workouts read, routines read/write, templates read,
  profile read); signed session cookie
- Vitest: rules engine, agent, round-trip preservation tests

## Environment variables (names only)

`HEVY_CLIENT_ID`, `HEVY_CLIENT_SECRET`, `DATABASE_URL`,
`SESSION_SECRET`, `NEBIUS_API_KEY`, `FASTROUTER_API_KEY`,
`GEMINI_API_KEY`. Secrets live in Doppler and are synced to Vercel
env — never in the repo, logs, or client bundle.

## Local development

```bash
npm ci
# create .env.local with the variables above
npm run dev        # http://localhost:3000
npx vitest run     # tests
npx tsc --noEmit   # typecheck
```

Hevy redirect URI must point at `<origin>/api/auth/hevy/callback`.

## Status

Tasks 1–8 verified live; Task 9 polish/README/submission pack done.
Remaining before Hevy Labs submission (entries due 16 Jan 2027
23:59 PST): Hevy Pro decision, first real write test, promotion,
review application with "Include my app in Hevy Labs".
