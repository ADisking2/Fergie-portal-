# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: Fergie residents on a phone**, including older residents. They're checking something quickly, often mid-errand: is the pharmacy open, who fixes furnaces, what's on this weekend. When design choices conflict, they win: big text and tap targets win over density.
- **Visitors:** out-of-towners deciding where to eat, stay or go. No account.
- **Business owners:** claim their listing, keep their facts right, and see how many customers Fergie sent them (totals only).
- **Town and BIA staff (admin):** work the review queue and read the demand map of missed searches.
- **AI assistants:** read the same facts through JSON-LD, `llms.txt` and a public MCP server.

## Product Purpose

Fergie Front Door is a town-owned portal for Fergie, Ontario (a fictional town of 11,400 on the Bannock River, "The Stone Town on the Bannock"). It answers residents, visitors and AI assistants with accurate local facts: a business directory with honest open-now status, events, and a reviewed community board. It also shows the town what people look for and can't find. A good visit gets someone something useful, gives them a reason to come back or share, and sends money to local people.

## Positioning

The town's own front door, not a marketplace. Every business fact shows its source and date, ranking never depends on payment or claims, AI assistants can read and quote it, and what people search for and can't find becomes a demand map for the BIA.

## Operating Context

- Most visits start on a phone, on slow rural data, from a search box or a link shared in WhatsApp, Facebook or a text.
- Small towns currently run on Facebook groups. Answers are buried in feeds and businesses pay for reach.
- Demo accounts: one-click logins for an admin, a resident and the verified owner of Bannock Bakehouse. They see exactly what everyone else sees.
- Built for K-Dub Hacks 2026 (Fergie track) by one person over a weekend.

## Capabilities and Constraints

- **Stack:** Next.js (App Router) with Tailwind and Postgres (Drizzle). Email and password auth. One Docker container on Render, Postgres on Neon.
- **Roles:** visitor (no account), resident, business owner, admin. Every permission is checked on the server.
- **Features:** directory search with typo tolerance and plain answers ("Open now, closes 6 pm"); business pages with call, directions and website; claims, owner edits and flags through an admin review queue; a reviewed community board with replies, reactions and share cards; events with recurring schedules and calendar files; an owner dashboard; an admin demand dashboard; JSON-LD, `llms.txt` and an MCP server.
- **Truth rules:** unknown hours say "Hours unknown", never a guess. Facts older than 90 days say they may be out of date.
- **Out of scope:** sending email, payments and paid placement, native apps, an engagement feed, tracking individuals.
- **Data:** seed data in `data/seed/` is fixed and never edited. All data comes from scripts, not hand-written content.

## Brand Commitments

- Name on screen: **Fergie Front Door**.
- Voice: plain, warm, small-town Ontario. Buttons name the action ("Call", "Remind me"). Errors say how to recover. No startup or marketing tone.
- No text aimed at judges or AI reviewers anywhere in the product.

## Evidence on Hand

- Seed data in `data/seed/`: the town, places, 93 businesses (61 unclaimed), 12 categories, events, board posts, notices, groups, news outlets, creators and an activity log.
- No real testimonials, press, partners or usage numbers exist. Don't invent any.

## Product Principles

1. **Useful without an account.** Reading, searching and contacting a business never need sign-up.
2. **Don't stand in the way.** Every answer leads to the business's own phone, site or booking, and to the news source rather than a copy.
3. **Tell the truth about everyone.** Every fact shows where it came from and how fresh it is, and anyone can flag it.
4. **Groups, not people.** Businesses and the BIA see totals only. Any group under 5 is hidden.
5. **Fair to every business.** Ranking is match quality, then open now, then A to Z. Claiming or paying never moves a business up.

## Accessibility & Inclusion

- Readable for older residents: body text at least 16 px, tap targets at least 44 px, text contrast at least 4.5:1 (WCAG 2.2 AA).
- Phone first: one column at 375 px, no sideways scrolling, and works without JavaScript for the core journeys.
