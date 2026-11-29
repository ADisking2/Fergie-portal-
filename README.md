# Fergie Front Door

> A town-owned front door to the internet for Fergie, Ontario: who does this, is it open, and how do I reach them? Answered without an account, with the source and date of every fact.

| | |
| --- | --- |
| **Live site** | https://fergie-portal-wz7w.onrender.com |
| **Demo video** | https://youtu.be/phBgvCDunCU |
| **Submission write-up** | [submission/SUBMISSION.md](submission/SUBMISSION.md) |

Built solo by **Aryan Dayani** for **K-Dub Hacks 2026**, on the *Smalltown Bigportal* track sponsored by James Strang. The original track brief is in [docs/TRACK.md](docs/TRACK.md).

---

## Why

In a small town, everything runs through the Facebook group. Answers get buried in a feed, businesses pay to reach their own neighbours, and AI assistants can't tell what exists, so they send people to the bigger town down the highway.

Fergie Front Door points the same kind of machine at the town instead: it helps people who never sign up, sends them straight to local businesses, and shows the town what people are looking for and can't find.

## Try it

Open the [live site](https://fergie-portal-wz7w.onrender.com). No account is needed to search or read anything.

To see every role, go to **Sign in** and use the one-click buttons:

| Demo login | Try this |
| --- | --- |
| **Demo resident** | Post "Lost dog near the river" on the Board (it waits for review), reply to a post, claim an unclaimed business, flag a wrong fact |
| **Demo business owner** | Verified owner of Bannock Bakehouse: edit its hours and watch them go live with a "verified owner, today" source; see customers sent (group counts only) |
| **Demo admin** | Work the review queue (posts, claims, edits, flags, reports), then open **Insights** for the demand map |

A good first search, signed out: **"is the pharmacy open?"**

## What it does

**Core features**

- **Directory that works without an account.** Search by name or plain questions (typos are fine), browse 12 categories, filter to open now. Every business page shows whether it's open right now, today's and weekly hours, holiday and seasonal hours, and Call, Directions, Website and Book buttons that go straight to the business.
- **Every fact tells the truth about itself.** Each fact shows where it came from and when. Hours older than 90 days say "may be out of date"; unknown hours say "Hours unknown", never a guess.
- **Claimable business pages.** A resident claims a business, an admin verifies it, and the verified owner's edits go live at once.
- **Community board.** Residents post to the town; every post is reviewed before it's public, and each one shares well, with its own preview image.
- **Admin review queue.** Posts, claims, edits from non-owners, flags and reports all wait here. Nothing skips it except a verified owner's edits to their own business.
- **Roles checked on the server.** Visitor, resident, business owner and admin permissions are enforced by the server, not just hidden in the interface.

**Beyond the core**

- **Fergie for AI.** schema.org structured data on every business and event page, `/llms.txt`, a sitemap, a read-only JSON API, and a public **MCP server** (`/mcp`) with six tools, so Claude or any MCP-capable assistant can answer questions about Fergie from the town's own records. The [Ask Fergie guide](https://fergie-portal-wz7w.onrender.com/ask) shows residents how to connect their own AI.
- **The Empty Storefront demand map.** Searches that found nothing, plus "report missing" taps, become a ranked list of what the town wants and no business offers (for example, bike repair), with trends and a privacy threshold.
- **WhatsApp line.** Ask about a business from WhatsApp, or post to the board after pairing your account. It runs on Vonage's free sandbox, so a phone must send the join message first and the sandbox allows 100 messages a month.

## Principles we built around

| Principle | In practice |
| --- | --- |
| Useful without an account | Search, every business page, events, the board, the API and the MCP server all work signed out |
| Don't stand in the way | Every page leads to the business's own phone, site or booking; news and groups get links, not copies |
| Tell the truth about everyone | Source and date on every fact; anyone can flag a fact; admins can correct or remove anything |
| Groups, not people | No tracking cookie; searches stored as words only; businesses see totals, with counts under 5 hidden |
| Fair to every business | Results ranked by match, never by payment or claim status; the rule is published on the site |

The full reasoning, the tradeoffs and the harm analysis are in [SUBMISSION.md](submission/SUBMISSION.md#principles).

## Run it locally

You only need [Docker Desktop](https://www.docker.com/products/docker-desktop/). No `.env` or secrets are required.

```bash
git clone https://github.com/ADisking2/Fergie-portal-.git
cd Fergie-portal-
docker compose up --build
# open http://localhost:3000
```

The first start creates the database, applies migrations and loads the Fergie seed data. To start over: `docker compose down -v && docker compose up`.

<details>
<summary>Without Docker</summary>

Needs Node 24 and any Postgres.

```bash
npm install
cp .env.example .env      # set DATABASE_URL (and AUTH_SECRET)
npm run seed              # creates tables and loads data/seed/ (safe to run twice)
npm run dev
```

</details>

**Checks**

```bash
npm test                  # unit tests
npm run lint              # type-check
npm run smoke             # end-to-end against a running site (BASE_URL=... to point elsewhere)
python data/check_data.py # the track's data checker
```

## How it's built

| Layer | Choice |
| --- | --- |
| App | Next.js 15 (App Router) and TypeScript, styled with Tailwind CSS 4 |
| Database | Postgres with Drizzle ORM: Postgres 17 in Docker locally, Neon in production |
| Auth | Email and password (scrypt-hashed), server-side sessions and role checks |
| AI access | MCP TypeScript SDK, schema.org JSON-LD, `llms.txt` |
| Messaging | Vonage Messages API sandbox for WhatsApp |
| Hosting | One Docker container on Render, built from the [Dockerfile](Dockerfile) on every push |
| Tests | Vitest unit tests, a smoke test of the live journeys, and GitHub Actions |

Deployment notes are in [docs/DEPLOY.md](docs/DEPLOY.md). The plan the build followed is in [docs/PRD.md](docs/PRD.md), and the design system in [DESIGN.md](DESIGN.md).

## Data

The app runs entirely on the track's fictional Fergie seed data in [`data/seed/`](data/seed/README.md): 93 businesses, 54 events, 221 board posts, three news outlets and 90 days of site activity. No data was added, and `python data/check_data.py` reports 0 flags. Everything is fictional; no real business or person is included.

## Repository map

```
.
├── src/app/              Pages, API routes, the MCP server route and the WhatsApp webhook
├── src/lib/              Search, hours, sources and freshness, auth, board, moderation, insights, WhatsApp
├── src/db/               Database schema; migrations live in drizzle/
├── scripts/              Seed loader, migrations and the smoke test
├── tests/                Unit tests
├── data/                 Track seed data, manifest and checker
├── docs/                 PRD, deployment notes, track brief, FAQ and resources
├── design/               Visual design reference
└── submission/           SUBMISSION.md: start here for judging
```

## Credits and license

Built with AI help (Claude Code with the Impeccable design skill); where it helped and where it was overruled is in [SUBMISSION.md](submission/SUBMISSION.md#how-we-used-ai). Libraries, fonts and services we didn't make are listed in [SUBMISSION.md](submission/SUBMISSION.md#work-we-didnt-make).

Track materials are released under [The Unlicense](LICENSE). Everything added for this project is licensed under [MIT No Attribution](submission/LICENSE).
