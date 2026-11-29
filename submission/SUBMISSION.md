# Submission

Judging starts here.
Fill in every section before the deadline.

You can link to code and files anywhere in the repo.
If judges can't reach it from this file, they can't judge it.

---

## Team

**Team name:** Fergie Front Door

| Name | Role on the team | Contact (optional) |
|---|---|---|
| Aryan Dayani | Solo: product, build, testing | |

---

## What we built

Fergie Front Door is a town-run portal that answers "who does this, is it open, and how do I reach them?" for residents and visitors without an account, with the source and date of every fact. It also makes Fergie readable by AI assistants through structured data and a public MCP server, and turns searches that find nothing into a demand map the town and its BIA can act on.

**Live URL:** https://fergie-portal-wz7w.onrender.com (deployment notes: [docs/DEPLOY.md](../docs/DEPLOY.md))

**Demo video:** https://youtu.be/phBgvCDunCU

**Public repo:** https://github.com/ADisking2/Fergie-portal-

**Code:**
- Pages and routes: [src/app/](../src/app/)
- Search, hours, sources and freshness: [src/lib/search.ts](../src/lib/search.ts), [src/lib/hours.ts](../src/lib/hours.ts), [src/lib/facts.ts](../src/lib/facts.ts)
- Roles and sessions: [src/lib/auth.ts](../src/lib/auth.ts); review queue and edits: [src/lib/moderation.ts](../src/lib/moderation.ts), [src/lib/edits.ts](../src/lib/edits.ts)
- Community board: [src/lib/board.ts](../src/lib/board.ts), [src/lib/boardRules.ts](../src/lib/boardRules.ts)
- Structured data: [src/lib/jsonld.ts](../src/lib/jsonld.ts); MCP server: [src/lib/mcpServer.ts](../src/lib/mcpServer.ts), [src/app/mcp/route.ts](../src/app/mcp/route.ts)
- Demand map: [src/lib/insights.ts](../src/lib/insights.ts), [src/app/admin/insights/page.tsx](../src/app/admin/insights/page.tsx)
- Database schema and migrations: [src/db/schema.ts](../src/db/schema.ts), [drizzle/](../drizzle/); seed loader: [scripts/seed.ts](../scripts/seed.ts)
- Tests: [tests/](../tests/) (unit), [scripts/smoke.ts](../scripts/smoke.ts) (end to end), [.github/workflows/ci.yml](../.github/workflows/ci.yml)

**Integrity:** Confirmed. Nothing in our repo, live site or video is written to influence judges or judging tools, and judges see exactly what every other user sees.

---

## Demo logins

The login page (`/login`) has a one-click button for each role. All three are checked by the smoke test ([scripts/smoke.ts](../scripts/smoke.ts)).

| Role | One-click button on the login page? | What a judge should try |
|---|---|---|
| Demo admin | Yes | Open **Review queue**: approve a held board post, verify or reject a claim, apply a resident's suggested edit (shown as before/after), keep or remove a reported reply. Open **Insights** for the demand map, customers sent by sector and listing freshness. |
| Demo resident | Yes | Post "Lost dog near the river" on the Board (it waits for review); reply and react to an approved post; suggest an edit or flag a mistake on any business; claim an unclaimed business (e.g. Fergie Roofing). |
| Demo business owner | Yes | Verified owner of Bannock Bakehouse: open **Your businesses** to see customers sent (group counts only) and tap "Yes, still accurate"; edit the bakery's hours and see them go live with a "verified owner, today" source. Their claim on Gorge View B&B is still pending, so edits there go to the queue. |

---

## How to run it locally

Needs Docker Desktop and nothing else. No `.env` and no secrets are required.

```bash
git clone https://github.com/ADisking2/Fergie-portal-.git
cd Fergie-portal-
docker compose up --build
# open http://localhost:3000
```

The first start creates the database, applies migrations and loads every file in `data/seed/`. Later starts keep your data. To start over: `docker compose down -v && docker compose up`.

Without Docker (Node 24 and any Postgres):

```bash
npm install
cp .env.example .env          # set DATABASE_URL (and AUTH_SECRET)
npm run seed                  # creates tables and loads data/seed/ (safe to run twice)
npm run dev
```

Checks: `npm test` (unit), `npm run smoke` (end to end against a running site, or `BASE_URL=... npm run smoke`), `python data/check_data.py`.
Deploying (Render + Neon): [docs/DEPLOY.md](../docs/DEPLOY.md).

---

## Core features checklist

| Core feature | Done? | Where to see it | Video timestamp |
|---|---|---|---|
| C1. Logins, with roles enforced on the server | Yes | `/signup`, `/login`. Every page and action checks the session and role on the server ([src/lib/auth.ts](../src/lib/auth.ts)); admin pages redirect non-admins to `/forbidden`, admin APIs return 401/403. Passwords hashed with scrypt; sessions stored as keyed hashes. || 1:25 (business owner), 2:06 (admin) |
| C2. Business directory, useful without logging in | Yes | `/directory`: search by name or need (typos and plain questions like "is the pharmacy open?" work), 12 categories, Open now / Closed / All tabs with counts (businesses with unknown hours appear only under All, never as closed). On phones the list is condensed: a category picker instead of chips, and each row keeps status, Call and Directions, with the rest on the business page. Business pages (`/business/riverside-pharmacy`): what it does, where, open or closed now, today's and weekly hours, holiday hours, Call / Directions / Website / Book. || 0:09 |
| C3. Claimable business pages that verified owners can edit | Yes | "Claim it" on any unclaimed business; admin verifies in the queue; the verified owner's edits go live at once. Every section of a business page names its source and date, and "Where these facts come from" lists them all. Hours older than 90 days say "may be out of date"; unknown hours say "Hours unknown". || 1:25 |
| C4. Community board, with shareable posts | Yes | `/board`: residents post; posts wait for review; approved posts are public with threaded replies and reactions from the seed. Each post has a share button (phone share sheet, WhatsApp, Facebook, text, email, copy link), Open Graph tags and its own preview image. || 0:34 |
| C5. Admin review queue | Yes | `/admin`: held board posts, claims, edits from anyone who isn't the verified owner, flags, closure reports, reported posts and replies, events and creator works, and new businesses and events sent in by residents ("Add business" on `/directory`, "Add event" on `/events`). Approve or reject does what each kind needs: approving a new business or event creates it, with the sender named as its source and unknown hours left as "Hours unknown"; every decision is logged with who, when and a note. || 2:06 |

---

## Modules we chose to build

| Module | What it does | Where to see it |
|---|---|---|
| Fergie for AI | Makes the town readable and askable by AI assistants: schema.org JSON-LD on every business and event page (hours, holiday hours, seasons, geo, offers, recurring event schedules), `/llms.txt`, a sitemap, a read-only JSON API, and a public MCP server with six tools (`search_businesses`, `is_open_now`, `get_business`, `list_categories`, `find_events`, `report_missing`) built on the same search as the website. A guide page teaches residents and owners to connect Claude and what to ask. | `/mcp`, `/use-with-ai`, `/llms.txt`, `/api/businesses?q=pharmacy`, view source on `/business/bannock-bakehouse` |
| WhatsApp line | Runs on Vonage's free Messages API sandbox: a phone sends the sandbox's join message once, only numbers that have joined can use it, and the sandbox allows 100 messages a month. Anyone who has joined can message it and ask about a business; the reply is the directory's answer, with where the hours came from and a link. Signed-in residents can connect their account with a one-time pairing code from their account page (single use, 10 minutes, stored hashed, 5 an hour, and a number is locked for an hour after 5 wrong codes), then send "post:" to post on the board under their own name, through the normal review queue and marked "via WhatsApp". Numbers are stored encrypted (AES-GCM) with a keyed hash for lookups; "disconnect" or the account page deletes both. Admins see that an account is connected, never the number. The inbound webhook only answers requests carrying the secret key in its URL (compared in constant time), and also checks Vonage's signed token when a signature secret is set; phone numbers, keys and secrets are never logged. | Video 2:57 to 3:58 ("is the pharmacy open?" on WhatsApp). `/ask#whatsapp`, `/account#whatsapp`, `/what-we-collect#whatsapp`, webhook `/api/whatsapp` |
| The Empty Storefront demand map | Turns searches that found nothing (from the website, the API and AI assistants) plus "Report missing" taps into ranked needs, with weekly trend, share from people in town, a live check of whether a business now fills the gap, and a privacy threshold. Also shows customers sent by sector and how fresh the listings are. | `/admin/insights` (demo admin), CSV at `/admin/insights/demand.csv` |

---

## Data

| Dataset (manifest id) | Kind (fetched, synthetic, hand-entered) | Source and license | Why you needed it |
|---|---|---|---|
| fergie-seed | synthetic | Track seed data, The Unlicense | Required. All 21 files are loaded by [scripts/seed.ts](../scripts/seed.ts), which only reads `data/`. |

We added no datasets. The other manifest entries (`census-2021-weights`, `met-open-access-works`) came with the track and aren't used by the app.

**Output of `python data/check_data.py`:** 0 flag(s), 0 warning(s)

---

## Principles

**1. Useful without an account.** Search, every business page, open-now answers, events with Add to calendar, the board, sharing, the JSON API and the MCP server all work signed out. An account is needed only to post, reply, react, claim, flag or add a business or event, so there is someone the review queue can hold accountable.

**2. Don't stand in the way.** Every business page leads with Call, Directions, Website and Book, which go straight to the business. Event pages link to the organizer and to tickets elsewhere. The MCP server tells assistants to give the business's page and contact details rather than answer in place. Board posts link to the businesses they mention. We don't host menus, checkouts or messaging between people and shops.

**3. Tell the truth about everyone.** Each fact shows where it came from and when (the seed's `sources` and `last_updated`). Hours more than 90 days old are labelled "may be out of date", unknown hours say "Hours unknown" or the listing's own "By appointment", a closed business says it closed, and seasonal places say when they reopen. Anyone signed in can flag a fact or suggest a correction; an admin can fix or remove anything; a verified owner's change is stamped "verified owner" with the date. The same facts, with the same caveats, go to AI assistants.
*Hard part:* most seed hours are older than 90 days, so many listings carry the "may be out of date" note. We kept the note rather than hide those listings or drop the warning, and gave owners a one-tap "Yes, still accurate" to clear it.

**4. Groups, not people.** Business dashboards show totals only, and any count under 5 reads "Fewer than 5". The demand map shows a need only after it came up in 5+ separate visits, and says how many needs are hidden. Searches are stored as words with no visitor ID, session ID, account or IP; searches that look like they contain a phone number, email or street address are not stored. RSVP counts are numbers, never names. Automated visitors (crawlers, link previews) aren't counted.
*Tracking decision:* the track's default is an accept-all cookie banner with six months of consent. We changed it: we set no tracking cookie at all, so there is nothing to consent to and no banner. The only cookie is the sign-in session, set when someone signs in. We gave up per-visitor recommendations and per-person lead analytics; group counts were enough for the owner dashboard and the demand map.

**5. Fair to every business.** Results are ordered by how well they match, then open now among equally good matches, then A to Z. Payment, claim status and popularity never change position, and the rule is written on "What we collect" (linked from every results page as "How results are ordered") and in the MCP server's instructions. Unclaimed businesses get the same page, structured data and ranking as claimed ones.
*Conflict:* "open now first" helps someone who needs a pharmacy right now (principle 1) but favours places with long hours (principle 5). We kept it only as a tie-breaker between equally good matches, made "Open now" a filter people choose, and say so openly.

**Where this could hurt someone, and what we did**

| Harm | Who | What we built |
|---|---|---|
| A board post names or shames someone, or gives out an address | Residents | Every post waits for review; posting rules are shown first; phone numbers, emails and street addresses are refused in posts and replies; anyone can report a post or reply, and three reports hide a reply until an admin decides. |
| A lost-pet or for-sale post is a scam | Residents | Posts that mention money are held with a "mentions money" reason for the reviewer and shown with a warning. |
| Wrong hours send someone to a closed pharmacy | Residents, businesses | Freshness and source on every fact; "may be out of date" after 90 days; holiday and seasonal hours applied; one-tap flag; owner's "still accurate" button. |
| Someone claims a business that isn't theirs | Owners | Claims wait for an admin; until verified, the claimant's edits are only suggestions; verifying one claim closes rival claims. |
| A business sees who looked at it | Residents | Totals only; counts under 5 hidden; no visitor IDs stored. |
| A missed search reveals a person | Residents | Needs shown only after 5+ visits; personal-looking searches not stored. |
| An AI assistant invents an answer | Residents | The MCP server answers only from the town's data, returns "I don't know" with real alternatives, and carries freshness warnings. |
| An admin misuses their power | Everyone | Every admin decision and edit is logged with who, when and a note, shown on the review queue. |

---

## Key decisions and tradeoffs

- **One Next.js app and one Postgres for every channel.** The website, JSON API, MCP server and dashboards share the same search and hours code, so a fact fixed once is right everywhere.
- **Deployed as a Docker container on Render with Neon Postgres** (the plan said Heroku). Render builds the same Dockerfile used locally; Neon's free tier hosts the database. The seed is loaded once from a laptop; migrations run on every start.
- **Our own email and password sign-in** (scrypt, database sessions) instead of an auth service: few moving parts, and demo logins are plain buttons.
- **Search written in TypeScript, not a search service.** It handles typos, plain questions and everyday words over 93 businesses with no extra infrastructure, and the MCP server reuses it.
- **Missed searches grouped by keyword, not by an AI model.** It's predictable, free and explainable to a BIA. The cost: different words for the same need ("swim class" vs "swimming lessons") stay separate.
- **Replies appear right away and can be reported; posts wait for review.** C5 lists board posts, claims and edits for the queue; holding every reply would stall conversations. Three reports hide a reply until reviewed.
- **No tracking cookie or banner** (see Principles, point 4).
- **Hand-built charts in HTML** for the dashboard, with values on every bar and a table view, instead of a chart library.

---

## What's not done

- Text-a-question by SMS, event reminders, the town map and the news feed: not built. The WhatsApp line is basic: it runs on Vonage's free sandbox (testers must join first, 100 messages a month), answers with the directory search rather than an AI model, and replies only once the Vonage settings in `.env.example` are filled in.
- Groups can't list an event under the group's name yet; only a verified owner can name their business as the organiser. The seed's older "event" queue items are text notes, so approving one only marks it decided.
- New businesses get the plain schema.org type `LocalBusiness` and no map pin until someone adds them.
- The paid "Plus" tier: not built, not even as a mock-up.
- Grouping missed searches by meaning (e.g. with an LLM): not built; keyword grouping only.
- Email is never sent (out of scope), and there is no password reset.
- The visual style follows a Lovable template used as a reference only (`design/reference/upvote/`), with darker text shades and larger tap targets for accessibility. The design system is written down in [DESIGN.md](../DESIGN.md) and the product context in [PRODUCT.md](../PRODUCT.md). We ran the Impeccable design skill's critique on the resident pages: it scored 26 out of 40 and found 5 priority issues, all fixed since. The fixes:
  - "Open now" no longer says a closed match doesn't exist.
  - The owner dashboard no longer lets hidden small counts be worked out from the total.
  - The home page shows today in town instead of all 93 businesses.
  - Results lead with a one-line answer.
  - The open/closed sign shows old hours on the sign itself.

  A second critique, run midway through the restyle, scored 28 out of 40; its priority issues were fixed too. None of it has been tested by residents.
- The site has no dark mode.
- Six businesses use two schema.org types (for example `VeterinaryCare` with `LocalBusiness`, as given in the seed). One offline validator we used doesn't support that; all other business and event pages pass it with no warnings.
- With another week: reminders by text, grouping missed searches by meaning, and testing with real residents.

---

## How we used AI

- **Claude Code** wrote most of the code, tests and this document, working from the PRD and team directives in [AGENTS.md](../AGENTS.md), with the team reviewing each block before moving on.
- **Where it helped most:** turning the seed's edge cases (unknown hours, past-midnight closing, holidays, seasonal businesses, pending claims) into tested code; the MCP server; finding problems by running the real thing (a production build that needed a database at build time, a smoke test that inflated the demand numbers).
- **Where we overruled it:** the deployment target changed from the planned Heroku to Render with Neon. We also moved the WhatsApp line from Twilio to Vonage: on Twilio's trial, the sandbox answered messages itself instead of forwarding them to our site.
  - When Heroku wasn't an option, we kept Docker instead of moving to a host that builds from source, so the same container runs locally and on Render.
  - We tried Meta's own WhatsApp Cloud API first. It needed a verified business portfolio and business email, so we dropped it and closed that pull request.
  - We didn't leave the look to Claude: we gave it a Lovable template as the visual reference and had it restyle every page to match, with darker text and bigger tap targets.
  - WhatsApp was planned as a core channel. We moved it to last, after the core features and bounties were working on the live site.
- **The product's own AI prompt** is the MCP server's instruction text in [src/lib/mcpServer.ts](../src/lib/mcpServer.ts), which tells assistants to answer only from the town's data and say when they don't know.

---

## Work we didn't make

| What | Source | License |
|---|---|---|
| Next.js 15 | vercel/next.js | MIT |
| React 19 | facebook/react | MIT |
| Tailwind CSS 4 | tailwindlabs/tailwindcss | MIT |
| Drizzle ORM / Drizzle Kit | drizzle-team | Apache-2.0 / MIT |
| postgres (postgres.js) | porsager/postgres | Unlicense |
| MCP TypeScript SDK | modelcontextprotocol/typescript-sdk | MIT |
| Zod | colinhacks/zod | MIT |
| Vitest, tsx, esbuild, TypeScript | vitest-dev, privatenumber, evanw, microsoft | MIT, MIT, MIT, Apache-2.0 |
| PostgreSQL 17 (Docker image) | postgresql.org | PostgreSQL License |
| Lucide icons (lucide-react) | lucide-icons/lucide | ISC |
| Manrope font (via next/font) | Google Fonts, Mikhail Sharanda | SIL Open Font License 1.1 |
| Node.js 24 (Docker image) | nodejs.org | MIT |
| Vonage Messages API sandbox (WhatsApp line), called directly over HTTPS without an SDK | Vonage | Vonage's terms of service |
| Fergie seed data | Track, `data/seed/` | The Unlicense |

Lovable "Feature Request & Voting Board" template, used as a visual design reference only.

There are no images from elsewhere.

---

## Bonus bounties claimed

| Bounty | Evidence | Video timestamp |
|---|---|---|
| 🗼 The Lighthouse Keeper | schema.org JSON-LD on every business page (from the seed's `schema_type`, with address, geo, grouped opening hours, holiday hours, seasonal dates, offers, payment, languages, accessibility) and every event page (status, attendance mode, place, organizer, offers, recurring schedule), plus `/llms.txt` and `/sitemap.xml`. Built by [src/lib/jsonld.ts](../src/lib/jsonld.ts), tested in [tests/jsonld.test.ts](../tests/jsonld.test.ts). Try `/business/riverside-pharmacy` or `/events/evt_002` in a structured-data validator. An assistant connected over MCP answers "is the pharmacy open?" from the same data (`is_open_now`). || Not in the video. Check `/business/riverside-pharmacy` (view source) and `/llms.txt` on the live site. |
| 🔥 Teach the Town to Fish | Public MCP server at `/mcp` with six tools, using the same data and search as the site ([src/lib/mcpServer.ts](../src/lib/mcpServer.ts)). The guide at `/use-with-ai` walks a resident or owner through connecting Claude, what to ask, what the assistant receives (live example), and its limits. || Not in the video. Check `/use-with-ai` and `/mcp` on the live site. |
| 🏚️ The Empty Storefront | `/admin/insights` (demo admin): needs ranked by searches that found nothing, from the seed's `activity.csv` plus live searches. Bike repair, swimming lessons and dog groomer show "No local business", with weekly trend, share from people in town and the exact words typed. Counts are traceable to `activity.csv` (method note on the page; CSV export). || 2:43 |
