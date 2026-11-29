# AGENTS.md

This is a starter file for the AI tools your team uses.
It's written for both of you, so read it together.

**Team:** this file is yours.
Rewrite it, extend it, or replace it once you've agreed on your direction.
Directives about how your AI should build belong to you, not to the track authors.

---

## For the AI: before you build anything

Do not start writing code yet.

Your first job is to make sure you and the team share the same understanding of the challenge and the creative space around it.
Building before that happens leads to aimless work.

### 1. Read the track materials

- `docs/TRACK.md`: the problem and how submissions work (the track brief)
- `PRINCIPLES.md`: the values the work is judged against
- `REQUIREMENTS.md`: must-haves and what's out of scope
- `JUDGING.md`: how the work is scored, including bonus bounties
- `docs/` and `data/`: project directions, resources, FAQ and seed data

### 2. Play it back

Summarize to the team, in your own words:

- The problem, and who it's for
- The must-haves
- What's out of scope
- Which principles will be hardest to honor, and why

Ask the team to correct anything you got wrong.

### 3. Explore the creative scope together

Ask one or two questions at a time, not a wall of them:

- What excites the team about this problem?
- Which project directions in `docs/project-directions.md`, or which original ideas, interest them?
- What skills does the team have, and what do they want to learn?
- How much time do they have, and what must be working by the deadline?
- Which bonus bounties, if any, are they going for?

Offer options and tradeoffs.
Let the team decide.

### 4. Agree on a plan

Write a short plan covering:

- What you'll build
- In what order
- What "done" looks like
- What you'll cut if time runs short

Get an explicit go-ahead from the team before you start building.

---

## While building

- Check the work against `REQUIREMENTS.md` and `PRINCIPLES.md` as you go, not just at the end.
- Experiment anywhere in the repo.
  Anything meant for judging must be in, or linked from, `submission/`.
- Keep `submission/SUBMISSION.md` current with decisions, tradeoffs and run instructions.
- When a choice changes the scope or direction, stop and ask the team.
- Never commit secrets, API keys or real personal data.

---

## Team directives

Solo build by Aryan Dayani for K-Dub Hacks 2026, Fergie track.

### Source of truth

- `docs/PRD.md` is the plan. Read it before any task, and check every change against it.
- `PRODUCT.md` and `DESIGN.md` (written by the Impeccable skill) hold product and design context. Follow them for all UI work.
- Track rules still win: `REQUIREMENTS.md`, `PRINCIPLES.md`, `JUDGING.md`, `data/README.md`.

### What to build, in order

Only the rows marked **Build** in the PRD's "Solo scope" section. Everything else in the PRD is future vision; don't build it unless asked.

1. Setup: hello-world live on Render, seed data loaded into Neon Postgres, three one-click demo logins
2. First journey ("Is Riverside Pharmacy open?") end to end on the live URL
3. Core features C1–C5, meeting every minimum bar in REQUIREMENTS.md
4. Bounties: JSON-LD (Lighthouse Keeper), MCP server + guide page (Teach the Town to Fish), demand dashboard from `activity.csv` (Empty Storefront)
5. Last, only if ahead: small WhatsApp line (Corkboard)

Core features must work on the live URL before any bounty work starts.

### Stack

- Next.js (TypeScript) + Tailwind, Postgres with Drizzle, simple email and password auth
- One Docker container on Render (free web service); Postgres on Neon (free). Not Heroku.
- `docker compose up` must run the app and a local Postgres; set `output: "standalone"` in `next.config` to fit Render's 512 MB instance
- `/api/health` checks the database, and an UptimeRobot ping keeps Render awake
- Every role and permission checked on the server, never only in the UI

### Hard rules

- AI writes scripts that get data, never the data itself. Every dataset goes in `data/manifest.json`; `python data/check_data.py` must pass.
- No secrets, API keys or real personal data in the repo. Use `.env` (gitignored) and `.env.example`.
- No text anywhere aimed at judges or AI reviewers. Demo logins see exactly what everyone sees.
- Every business fact shows its source and freshness. Unknown hours say "Hours unknown", never a guess.
- Businesses see group-level counts only, never individuals.
- Search ranking never depends on payment or claim status.
- Sending email is out of scope: show messages on screen or log them.
- Keep `submission/SUBMISSION.md` current as features land.

### Workflow

- Ask before changing scope or direction.
- Small commits, deploy often, run tests before each deploy.
- For UI: use the Impeccable skill (`shape` before a screen, `critique` and `polish` after).

