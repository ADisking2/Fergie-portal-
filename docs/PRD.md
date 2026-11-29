# PRD: Fergie Town Portal (K-Dub Hacks 2026)

Nov 28, 2026 · @Aryan

## Overview

Fergie Front Door is a town-owned portal that answers residents, visitors and AI assistants with accurate local facts, and shows the town what people look for and can't find.

**Problem.** Small towns run on Facebook groups. Answers are buried in feeds, businesses pay for reach, and AI assistants can't tell what exists, so they send people to the bigger town nearby. Nobody in town sees what people need and can't find.

**Why now.** People increasingly ask an AI assistant instead of searching. An assistant only recommends what it can read and trust. A town that publishes clean, structured facts gets found.

**Our bet.** Every team will build a directory. We build the core, then go deep on two things: making Fergie readable by AI assistants, and turning missed searches into a demand map the BIA can act on.

## First journey (build this before anything else)

One complete journey works end to end, on the live URL, before any other feature is started.

**"Is it open?"** A resident wants to know if Riverside Pharmacy (in the seed data) is open and call it.

1. Resident opens Fergie on their phone (no account) or messages the Fergie WhatsApp number
2. Types or says "is the pharmacy open?"
3. Gets a clear answer: name, open or closed now, today's hours, last-verified date
4. Taps **Call** or **Directions**
5. The referral is counted on the owner's dashboard

**What could go wrong on this journey, and what must happen**

| Situation | Required behaviour |
| --- | --- |
| No business matches | Says so plainly, offers "Report missing", logs a missed search |
| Two pharmacies match | Shows both, open one first |
| Hours not verified in 90 days | Shows the answer with a "may be out of date" note |
| Closed now | Says when it opens next and offers "Text me when it opens" |
| Typo or voice note mis-heard ("farmacy") | Still finds the pharmacy |
| AI unsure | Answers "I don't know" with the closest real results, never a made-up business |
| Business has no phone number | Hides Call, shows Directions and website |

Each row is a test in the Testing section. Only after this journey passes do we build events, the map and the other agents.

## Solo scope (what actually gets built)

This is a one-person build in roughly a day and a half, and the track sizes the core alone for a team of three. Everything else in this PRD is the long-term vision; only the rows marked **Build** are this weekend's work.

| Part | Decision | Why |
| --- | --- | --- |
| C1–C5 core features + eligibility | **Build** | Pass or fail, 20 points, and bounties need them at 7+ |
| First journey ("Is it open?") on the web | **Build** | Part of C2; proves the core works |
| Lighthouse Keeper: JSON-LD on business and event pages, llms.txt | **Build** | Seed already has `schema_type`, hours, geo; a few hours of work for up to 15 points |
| Teach the Town to Fish: MCP server + "Use Fergie from your AI" guide page | **Build** | Your strongest skill; reuses the same search code |
| Empty Storefront: demand dashboard from `activity.csv` | **Build if time** | Data already exists; a simple ranked table and chart is enough |
| Share previews (Open Graph) for posts and businesses | **Build** | Required by C4, quick |
| Events page with Add to calendar | **Build if time** | Seed has 54 events; skip reminders |
| Corkboard: WhatsApp text line (ask "is it open?", post to the board), then QR codes and printable flyers | **Build last, once everything above is live** | Small version only: Vonage sandbox, reuses the search code, posts go into the review queue (about 3–4 hours). Claim Corkboard as the third bounty if the Empty Storefront isn't done |
| Voice notes, calls, multiple agents, reminders scheduler | **Cut** | Too much setup for one person; mention as next steps |
| Map, news briefing, alerts, Ask Fergie chat | **Cut** | Nice, not scored as core; MCP covers the AI angle |
| Paid Plus tier | **Cut to a mock-up** | Show what it would include on the owner dashboard, no billing |

**Stack for a solo build:** one Next.js app with Postgres (Prisma or Drizzle), simple email and password auth, Docker on Render, Postgres on Neon. Vonage only at the very end for the WhatsApp line; no scheduler, so fewer things to break.

**Rule:** core features working and deployed before touching any bounty.

## Goals and success metrics

The track judges a visit by what it does for the town, not how long it lasts. Our metrics follow its three tests of a good visit.

| Good-visit test | What we measure | Demo target |
| --- | --- | --- |
| Gets someone something useful | Searches that end on a business, event or service page | Visible answer in under 3 taps |
| Gives a reason to return or share | Share-link clicks, digest sign-ups (email or SMS, no account) | One-tap share on every page |
| Sends money to local people | Outbound clicks to call, directions, website, deal code | Referral count per business on its dashboard |
| AI can find the town | Assistant answers Fergie questions from our data | Live MCP query in the demo |
| Town learns what's missing | Missed searches grouped by need | Top 10 gaps on the BIA dashboard |

**Non-goals:** an algorithmic engagement feed (the community board is a plain, reviewed board, newest first); paid reach for businesses; user profiles or tracking individuals; rebuilding Facebook; native iOS or Android apps (the web app works on phones instead).

## Users and needs

| User | Needs | What we give them | Account? |
| --- | --- | --- | --- |
| Resident | Who does this, is it open, what's on | Search with plain answers, open-now filter, events list, text-a-question, printed weekly digest | Not to read or ask; yes to post, claim or flag |
| Visitor | Where to eat, stay, go | Clean pages that link straight to the business | No |
| AI assistant | Facts it can read and trust | JSON-LD on every page, llms.txt, public MCP server | No |
| Business owner | Be found, keep facts right, no pay-for-reach | Claim and edit listing, one-tap "still accurate?" check, referral stats | Yes (demo login) |
| Local news and groups | More traffic, not competition | "This week in Fergie" feed that links to their stories, plus click counts back to them | Optional |
| Town or BIA | What's missing, what's working | Missed-search demand map, referrals by sector, freshness report | Yes (demo admin) |

## Core features and eligibility (required)

These are the track's five required core features (C1–C5 in \[REQUIREMENTS.md\](https://github.com/js-dot-consulting/smalltown-bigportal/blob/main/REQUIREMENTS.md)) and its pass-or-fail eligibility rules. Core features are worth 20 of 100 points, and bonus bounties only count if they average 7 out of 10, so they come before any bet.

### Roles

| Role | Who | Can do |
| --- | --- | --- |
| Visitor | Anyone, no account | Search and read everything public, contact businesses, sign up for event reminders |
| Resident | Anyone who signs up | Everything a visitor can, plus post to the community board, claim a business, flag mistakes |
| Business owner | Resident who claimed a business | Suggest edits; once an admin verifies them, edits to their own business go live without review |
| Admin | Runs the site | Works the review queue, verifies owners, edits or removes anything |

An owner can own several businesses; verification covers only those they were verified for. Their board posts still go through review.

### Core features

- [ ] **C1 Logins and roles:** residents sign up and sign in (simple email and password, no reset needed). Every permission is checked on the server, not only hidden in the UI
- [ ] **C2 Business directory:** no-account search by name, browse by 12 categories, business page with what it does, where, hours, open now, how to reach it, and links out to its site, phone or booking
- [ ] **C3 Claimable business pages:** a resident claims a business; an admin verifies the claim; a verified owner's edits go live right away. **Every fact shows its source and how fresh it is**, using the seed's `sources` and `last_updated` fields
- [ ] **C4 Community board:** signed-in residents post to the town (lost dog, road closure, general message). Approved posts are public, with threaded replies and reactions from the seed. Each post has a share link with Open Graph tags so it previews well in WhatsApp, Facebook and texts
- [ ] **C5 Admin review queue:** board posts, business claims, edits from anyone who isn't the verified owner, and flags all wait for an admin to approve or reject. Nothing skips it except a verified owner's edits to their own business. Every admin page and action is refused on the server to non-admins

### Eligibility (pass or fail)

- [ ] Front end and back end with real data flowing between them
- [ ] Live at a public URL for the whole judging period
- [ ] One-click demo logins: `u_demo_admin`, `u_demo_resident`, `u_demo_owner` (verified owner of Bannock Bakehouse)
- [ ] `submission/SUBMISSION.md` filled in
- [ ] No secrets, API keys or real personal data in the repo
- [ ] Demo video showing the live site
- [ ] Public repo by the deadline
- [ ] Runs on the Fergie seed data in `data/seed/`; every added dataset listed in `data/manifest.json` and `python data/check_data.py` passes. AI can write the script that gets data, never the data itself

Also part of our core: a town config file so any town can swap in its own name and data, and a phone-first layout.

- [ ] **Works well on phones:** the web app is mobile-first and tested in phone browsers (Safari on iPhone, Chrome on Android); no native iOS or Android app (see Design: Mobile-first)

## Events page

Every event gets its own page where anyone can sign up for a reminder in one step, with no account.

### Events list (`/events`)

- Filters: Today, This weekend, This week, Free, Family, Outdoors
- Each card: title, date and time, place, free or price, "Remind me" button
- Toggle between list view and map view (pins from the town map)

### Event page (`/events/[slug]`)

- Title, date and time, place with a small map and directions link
- Description, organizer, cost, accessibility notes, what to bring
- "Going" count, shown as a number only, never names
- Buttons: Remind me, Add to calendar (.ics, Google, Apple), Share
- Links to the organizer and any local news coverage
- JSON-LD `Event` markup, so AI assistants can find and recommend it

### Sign-up and reminders

1. Tap **Remind me** and enter a phone number or email, nothing else
2. Choose the channel: WhatsApp, text or email (sending email is out of scope, so email reminders are shown on screen and logged instead of sent)
3. Tick the consent box: "Send me reminders for this event. Reply STOP anytime."
4. Get a confirmation right away, with the calendar link

| When | Message |
| --- | --- |
| On sign-up | Confirmation with date, time, place and calendar link |
| 1 day before | Reminder with directions and weather note if outdoors |
| 1 hour before | Short reminder with the address |
| If changed or cancelled | Update right away |
| Afterwards (optional) | "Want reminders for similar events?" |

- Residents can also text "remind me farmers market" or send a voice note to the Fergie number to sign up
- Contact details are deleted 7 days after the event unless the person opts in to more alerts

### Organizers

- Business owners and community groups add or edit events from their demo login
- They see sign-up counts and reminder clicks, never the phone numbers or emails
- Admin approves new organizers before their events go live

## Town map

- Full-screen map at `/map` with pins for businesses, services and this week's events, coloured by category
- "Open now" filter and an events-only layer
- Tap a pin: call, directions, or open its page
- Built with Leaflet + OpenStreetMap (free, no API key); load it client-side only (`ssr: false`)

## Text-first agents

For most residents, texting the town is easier than opening a website, so every feature also works by text, voice note or phone call to one Fergie number.

**One number, many agents.** A router reads each message and hands it to the right agent. The resident never picks one; they just text.

| Agent | Handles | Example message | Tools |
| --- | --- | --- | --- |
| Ask Fergie | Questions about businesses, hours, services | "Is the pharmacy open?" | `search_businesses`, `is_open_now` |
| Events Agent | Finding events, sign-ups, organizer posts from photos or voice notes | "Remind me about the farmers market" | `find_events`, `create_event_draft`, `signup_reminder`, `notify_signups` |
| Reminders Agent | Sends every scheduled text, voice note or call; "text me when it opens" | "Tell me when the pharmacy opens" | `schedule_message`, `cancel_message` |
| Alerts Agent | Opt-in town notices: road closures, water, weather | "JOIN road closures" | `subscribe`, `send_alert` |
| News Agent | Daily one-minute audio briefing, tip line to local news | "What's new in town?" | `get_headlines`, `send_tip` |
| Listings Agent | Monthly "still accurate?" texts to owners, fixes from replies | "Hours are now 8 to 6" | `update_listing`, `flag_listing` |

**Channels**

- **WhatsApp (primary):** text and voice notes, photos of posters, replies as text or voice note
- **SMS (fallback):** same agents, for residents without WhatsApp; most older residents text but may not use WhatsApp
- **Phone call:** speech in, spoken answer out
- **Website chat** with a mic button (Web Speech API)

**WhatsApp setup notes**

- Hackathon: Vonage's Messages API sandbox is free; testers join by sending its join message to the sandbox number
- Production: needs a WhatsApp Business account verified through Meta
- Replies within 24 hours of a resident's last message can say anything; reminders and alerts sent later must use pre-approved message templates ("Reminder: {event} starts at {time}")
- Write the templates early: confirmation, day-before, hour-before, change or cancel, alert

**Rules for every agent**

- Answers only from Fergie's data and always links or names the source; says "I don't know" instead of guessing
- Anything it can't answer is logged as a missed search
- Nothing goes live and no one is messaged without a human "YES" (organizer, owner or admin)
- Opt-in only; every message ends with "Reply STOP to unsubscribe"; phone numbers stored with topic choices only
- iMessage can't be reached by bots, so iPhone users text the number as regular SMS

**Demo moment:** text a photo of a paper poster, reply YES to the draft, then send a voice note "remind me about it" and get the confirmation back.

## Deep-dive bets

We go deep on bet 1 and use bet 2 as the payoff for the town. Bet 3 makes both trustworthy. Bets 4 and 5 are lighter builds that cover the brief's other hard questions: offline neighbours and local news.

### Bet 1: Fergie is readable by AI

- schema.org JSON-LD (`LocalBusiness`, `Event`, `GovernmentService`) on every page
- `/llms.txt` that lists the town's key pages and data feeds
- A public **MCP server** with tools like `search_businesses`, `is_open_now`, `events_this_week`, `report_missing`
- A public JSON API for the same data
- **Demo moment:** ask Claude "who fixes furnaces in Fergie and is open Saturday?" and it answers from our MCP server, linking to the business

### Bet 2: Missed searches become a demand map

- Every search that returns nothing is logged as an anonymous query only: no IP, no user ID, no session
- An LLM groups queries into needs ("daycare", "vegan food", "kids' swim lessons")
- The BIA dashboard shows the top gaps by month, with counts, plus a "report missing" button residents can tap
- **Demo moment:** "47 people looked for a daycare this month and found none"

### Bet 3: Listings stay true

- "Last verified" date on every listing
- Monthly one-tap "still accurate?" email or SMS to owners
- Residents can flag wrong info ("closed when listed open")
- Stale listings (not verified in 90 days) are marked, and admin sees a freshness report

### Bet 4: Reach people who never open an app

- **Text-a-question:** text "plumber" or "what's on Saturday" to a Fergie number and get three local answers back, from the same data and search
- **Printable weekly digest:** a one-page PDF of this week's events, new businesses and notices, generated automatically for the library, post office and coffee shops to post
- **Demo fallback:** if a paid SMS number isn't possible, show a simulated text thread backed by the real search

### Bet 5: Local news and groups gain attention

- **"This week in Fergie" feed:** headlines and short summaries from local news and community groups, linking out to the full story on their site
- **Ask Fergie cites local news:** "What's happening with the arena?" gets a two-line answer and a link to the story
- **Audio briefing:** a one-minute daily voice note of headlines, events and notices for opted-in residents, each item naming its source
- **Tip line:** residents text or voice-note a tip; with their permission it goes to the local paper or group
- **Story ideas:** top missed searches shared with local news ("many searched for arena reopening")
- **Traffic report per source:** clicks, briefing listens and tips sent
- Short summaries and links only, never full articles

## Modules and bounties we claim

**Modules (scored for depth, then averaged).** We list two deep modules in SUBMISSION.md, not every bet, because more shallow modules lower the average:

1. **Fergie for AI and every phone:** structured data, MCP server, Ask Fergie on web and WhatsApp (Bets 1 and 4)
2. **The Empty Storefront demand map:** missed searches turned into gaps the BIA can act on (Bet 2)

Events with reminders, the map, freshness checks and local news are supporting features, not listed modules.

**Bounties (claim exactly 3, up to 15 points each, only paid if core features average 7+):**

| Bounty | What earns it | Our build | Evidence for judges |
| --- | --- | --- | --- |
| 🗼 The Lighthouse Keeper | Business pages carry structured data that passes a validator; an AI assistant can answer who, where and when open | JSON-LD from each business's `schema_type`, hours, address and geo; also `Event` markup; llms.txt | Rich Results Test and Schema.org validator screenshots; a recorded assistant answering from a page |
| 🏚️ The Empty Storefront | An insight view that shows a real gap and convinces a BIA it's real | Demand map from `activity.csv` zero-result searches (e.g. "bike repair") plus live missed searches, with counts, trend and "no local business offers this" check | BIA dashboard in the demo video, with the query counts traceable to the data |
| 🔥 Teach the Town to Fish | Residents leave more capable; e.g. the portal works as an MCP server | Public MCP server plus a short "Use Fergie from your own AI" guide page that walks a resident or owner through connecting Claude and asking real questions | A resident connecting Claude to Fergie in the video, and the guide page live |

**Backup:** 📌 The Corkboard (text line, printable flyers for board posts, QR codes for shop windows) if one of the three falls short. A bounty listed fourth is ignored, so we list only three.

**Judging integrity:** no text anywhere (code, README, site, alt text, video) aimed at judges or AI reviewers; demo logins see exactly what everyone sees; the data checker is never edited.

## Revenue model

The portal makes money for the town without taking a cut of any sale or charging businesses for reach.

| Source | Who pays | Why it doesn't get between customer and shop |
| --- | --- | --- |
| Business "Plus" tier (track's model) | Local businesses, monthly | Claiming stays free. Plus adds deeper lead analytics (trends, where visitors came from, which actions, all group-level) and extra details and decoration on their own page. Never a better position |
| Flat hosting fee | Town or BIA, yearly | Paid like a public service; every listing is free and ranked the same |
| "From Fergie" deal codes | Free to businesses | Uses the seed's `deals` field; proves the portal sent customers without taking a commission |
| Demand-map reports | BIA or economic development office | Group-level gaps ("bike repair: searched often, no result") for people deciding what to open |

Payments are out of scope: we track what each business owes and show it clearly, with no real charges.

Rule: search results and the directory are never paid placements. Sponsored event listings were dropped because paying must never put one business in place of another.

## Privacy and trust

We learn from everyone by learning about the town, never about a person.

- No account needed for anything a visitor does, including event reminders
- **Tracking decision:** the track's default is an accept-all cookie banner with six-month consent. We change it, and explain why in SUBMISSION.md:
  - Without consent, we record only anonymous counts (page, search text, business, action), no visitor ID
  - The banner offers "Accept" and "Only anonymous counts" equally; choosing either is one tap; consent lasts six months and can be changed from the footer
  - With consent, a visitor ID links visits so recommendations improve; it is never shown to businesses
- **Businesses see the town, not people:** dashboards show totals and trends only, with any group under 5 people hidden so nobody can be singled out. A person's details reach a business only when they choose to contact it
- No third-party trackers or ad pixels
- Missed searches kept as text only; queries that look personal (names, phone numbers, addresses) are dropped before saving
- A plain-language **"What we collect"** page, linked in the footer and from the banner
- Every fact on a business page can be flagged by anyone and corrected or removed through the review queue
- We link out to local news and group posts rather than copying them, and show creators the clicks we sent

How each of the track's five principles shows up in the build:

| Principle | How we honour it | Where it gets hard |
| --- | --- | --- |
| 1. Useful without an account | Search, business pages, events, map, Ask Fergie, reminders and the WhatsApp line all work without signing up | Posting and claiming need an account so the review queue can hold people accountable |
| 2. Don't stand in the way | Every page leads to the business's own phone, site or booking; news and groups get links, not copies | Ask Fergie answers in place, so every answer must still link out |
| 3. Tell the truth about everyone | Every fact shows its source and date; anyone can flag it; admin can correct or remove it | Stale facts from the seed stay visible with a "may be out of date" label rather than hidden |
| 4. Groups, not people | Business dashboards show totals only, small groups hidden, no names | Lead analytics are what businesses pay for, so we sell trends, never people |
| 5. Fair to every business | Ranking rules below; paying never changes position | "Open now first" helps visitors but favours long hours; we show the rule openly |

## Fairness: how results are ordered

- Search ranks by how well the business matches the words, then distance if location is shared; never by payment, claim status or popularity alone
- Ties are broken by name order, and "open now" is a filter the visitor chooses, not a hidden boost
- Unclaimed businesses (61 of 93 in the seed) get the same page and ranking as claimed ones
- Paid businesses get extras on their own page and in their own dashboard, never a better position
- The ranking rule is written in plain words on the "What we collect" page

## Where this could hurt someone

The judges test for harm, so each risk below has a fix built in and goes in SUBMISSION.md.

| Harm | Who | What we do |
| --- | --- | --- |
| A board post names or shames a private person, or reveals an address | Residents | Every post goes through the review queue; posting rules shown before posting; anyone can report a post or reply |
| A lost-dog or found-item post invites scams | Residents | Contact goes through the post owner's choice of contact; warning on posts asking for money |
| A stale fact sends someone to a closed shop, or wrong hours for a pharmacy | Residents, businesses | Freshness shown on every fact; facts older than 90 days labelled; one-tap flag; owner gets a "still accurate?" prompt |
| Someone claims a business that isn't theirs | Business owners | Claims wait in the review queue; edits before verification also wait; admin sees who claimed what |
| A business sees who looked at it | Residents | Dashboards show groups only, small counts hidden |
| Missed-search data reveals a person ("divorce lawyer" from one visitor) | Residents | Queries shown to the BIA only when 5+ different visitors searched them; personal-looking queries dropped |
| Ask Fergie gives a wrong answer about health or safety | Residents | Answers only from data with a source link; says "I don't know"; urgent notices (water, roads) come straight from the town's notices, not the AI |
| Reminders or alerts become spam | Residents | Opt-in only, STOP works everywhere, numbers deleted 7 days after the event |
| A business is unfairly buried | Businesses | Fairness rules above; no paid placement |
| Admin power misused | Everyone | Every admin action is logged with who and when |

## Tech stack and architecture

One container and one database serve every channel, so a fact fixed once is right on the website, in WhatsApp, for AI assistants and on the BIA dashboard at the same time.

```
Visitors and residents (web, any phone) --> Web pages (Next.js) ------------\
WhatsApp and SMS (via Vonage sandbox)  --> Agent router (Ask Fergie) -----\  \
AI assistants (Claude, ChatGPT)        --> MCP server and JSON API ----------> Neon Postgres (seed data, posts,
Owners and admin (demo logins)         --> Review queue and dashboards ---/      claims, queue, sources, counts)
                                           [all inside one Docker container on Render]
```

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js + Tailwind (TypeScript) in a Docker container on Render | Server-rendered pages AI crawlers can read; always-on container runs reminders and webhooks |
| Data and auth | Postgres (Docker locally, Neon in production) with Drizzle + email and password auth | Same database everywhere; simple demo-role logins |
| AI interface | MCP server (TypeScript SDK) + JSON API | Assistants query the town directly |
| AI grouping | Claude API, keyword fallback | Turns missed searches into needs |
| Design | Impeccable skill in Claude Code | Avoids the generic AI-built look; `/critique` and `/polish` before ship |

The stack is a suggestion. Swap any layer for what the team knows best.

## Design (Impeccable)

All UI is designed and checked with the Impeccable skill, so Fergie looks built for this town, not like a generic AI-made template. Judging is partly AI-based, and polish shows.

### Setup

1. Install in Claude Code: `npx -y skills add pbakaus/impeccable --skill impeccable --agent claude-code`
2. Run `/impeccable init` and give it this PRD. It writes **PRODUCT.md**: users, jobs, constraints, platform = web, stack
3. On the first surface, Impeccable's new-work flow creates **DESIGN.md**: the visual world (type, palette, density, one signature move). Every later page follows it

### Mode per surface

Impeccable sets the design approach by what success looks like on each page.

| Surface | Mode | What matters |
| --- | --- | --- |
| Home, search, Ask Fergie chat | Operate | Answer in seconds; familiar search and controls |
| Business and event pages | Operate | Hours, open status and the call, directions, Remind me buttons first |
| Town map | Operate | Pins and filters readable at a glance on a phone |
| Owner and BIA dashboards | Operate | Scannable tables and charts, clear empty and loading states |
| Local news feed, "What we collect", About | Read | Comfortable reading, clear structure |
| Login page with 3 demo logins | Operate | Three obvious one-click buttons |

### Visual direction (to confirm in new-work)

- Small-town Ontario, warm and local, not tech-startup
- One signature move, named concretely. Candidate: open or closed status drawn like a shop's door sign, used on every business card, pin and page
- Readable for older residents: generous text size, large tap targets, strong contrast

### Mobile-first

Most residents will open Fergie on a phone, so every page is designed for a 375 px screen first, then scaled up to desktop.

- **Layout:** one column on phones; no sideways scrolling; tables turn into stacked cards on small screens
- **Navigation:** bottom tab bar on phones (Home, Map, Events, Ask); top nav on desktop
- **Tap targets:** at least 44 by 44 px; main actions (Call, Directions, Remind me) as full-width buttons near the thumb
- **Phone actions:** Call opens the dialer (`tel:`), Directions opens the phone's maps app, Add to calendar opens the phone's calendar, Share uses the phone's share sheet
- **Text:** body at least 16 px so iPhones don't zoom on form fields
- **Map:** full-screen on phones with a bottom sheet for the selected pin; filters as chips
- **Ask Fergie:** chat opens full-screen with the mic button and keyboard-safe input
- **Speed:** first page loads fast on slow rural data; compress images, lazy-load the map
- **Add to home screen:** a web app manifest and icon so residents can save Fergie like an app (installable web app, no app store)
- **Test on:** a real iPhone (Safari) and Android (Chrome), plus Impeccable's `adapt` and `audit`

### Design references

AI design looks generic unless it's given examples and the reason each one is liked. Before building each screen, collect 2 or 3 references and paste them into Claude Code with one line on what to take from each.

- **Where to look:** [Mobbin](https://mobbin.com) (real app screens) and [21st.dev](https://21st.dev) (components with code to copy)
- **What to collect:** a search-first home screen, a business or place page with open status, an event page with a sign-up button, a map with a bottom sheet, a chat screen with a mic, a simple dashboard
- **How to brief it:** name the behaviour, not just the look. Example: "Take this card's open-now badge: status readable at a glance without opening the page"
- Keep the references in `design/references/` with a short `README.md` of what each one is for

### Per-screen design questions

Answer these for every screen before building it, then click through the result and judge it yourself.

| Screen | What stands out first | What changes when you act | Feedback on tap |
| --- | --- | --- | --- |
| Home and search | The search box | Results replace suggestions as you type | Results appear instantly; empty result offers "Report missing" |
| Business page | Open or closed now, and today's hours | Nothing to change; it's an answer | Call opens dialer; Directions opens maps |
| Event page | Date, time and the Remind me button | Button turns into "You're signed up" | Confirmation card appears |
| Map | Pins near you and the open-now filter | Selected pin opens a bottom sheet | Pin highlights; sheet slides up |
| Ask Fergie chat | The answer, with its source link | New answer streams in | Mic shows it's listening |
| Owner dashboard | Customers sent this month | Listing edits save in place | "Saved" message; listing shows new verified date |
| BIA dashboard | Top missed searches this month | Filters change the chart | Chart updates without reloading |

### A satisfying finish

Every main journey ends with a clear confirmation, not just a changed button.

- **Remind me:** a "You're signed up" card with event, time, place, how they'll be reminded and an Add to calendar button
- **Report missing:** "Thanks. 12 others have asked for this too" so residents see they're heard
- **Owner verifies listing:** "Your listing is up to date" with the new verified date
- **WhatsApp and SMS:** the same confirmations as short messages

### Quality floor (from Impeccable's craft floor)

- Text contrast at least 4.5:1 (large text 3:1)
- Every state designed: hover, focus, loading, error, empty. Empty search shows "Report missing" instead of a dead end
- Body text 65–75 characters per line
- Real icons from one library; no emoji standing in for icons
- Avoid: gradient text, grids of same-size icon cards as page structure, small labels above headings, decorative glass blur
- Theme browser details: focus rings, text selection, scrollbars
- Copy in Fergie's own words; buttons name the action ("Remind me", "Call"), errors say how to recover

### Command workflow

| When | Command | Purpose |
| --- | --- | --- |
| Kickoff | `init` | PRODUCT.md from this PRD |
| Before each new surface | `shape` | Plan the page's UX before code |
| Mid-build | `critique` | Scored UX review; fix the top issues |
| After features work | `adapt` | Phone-first layouts |
| After features work | `clarify` | Labels, messages, errors |
| Before demo | `audit` | Accessibility, performance, responsive checks |
| Before demo | `harden` | Edge cases: empty data, long names, failures |
| Last | `polish` | Final quality pass before recording the video |

## Deployment (Docker on Render, Postgres on Neon)

Fergie ships as one Docker container on [Render](https://render.com) (free web service, built from our Dockerfile) with Postgres on [Neon](https://neon.tech) (free). The same container runs locally with `docker compose up`, so any town can run it with one command. Heroku was dropped because the student credit wasn't available.

### What runs where

| Piece | Runs in | Notes |
| --- | --- | --- |
| Next.js web app | `app` container | Pages, dashboards, demo logins |
| MCP server and JSON API | `app` container | API routes at `/mcp` and `/api` |
| WhatsApp, SMS and call webhooks | `app` container | Vonage calls `/api/whatsapp`, `/api/sms`, `/api/voice` |
| Reminder scheduler | `app` container | `node-cron` checks every minute for due reminders |
| Database | `db` container (Postgres) locally; Neon Postgres in production | Seed data loaded on first start |

### Files in the repo

- `Dockerfile`: multi-stage build (install, build, small runtime image)
- `docker-compose.yml`: `app` + `db`, so `docker compose up` runs everything locally with Fergie seed data
- `.env.example`: every variable listed with blank values; the real `.env` is in `.gitignore`
- `scripts/seed.ts`: loads `data/seed/` and creates the three demo accounts

### Steps

1. **Neon:** create a free project at neon.tech and copy the connection string (it ends in `sslmode=require`)
2. **Render:** New → Web Service → connect `ADisking2/Fergie-portal-`; Render detects the Dockerfile; instance type Free
3. Set environment variables in Render: `DATABASE_URL` (from Neon), `AUTH_SECRET`; later `ANTHROPIC_API_KEY` and Vonage keys only if used
4. Every push to `main` rebuilds and redeploys automatically
5. Run migrations and the seed once against Neon from a laptop: `DATABASE_URL="<neon string>" npm run seed`
6. **UptimeRobot:** monitor `https://<app>.onrender.com/api/health` every 5 minutes so the free service doesn't sleep before judges open it
7. Use the onrender.com URL, or attach a custom domain

### Rules

- Secrets never go in the image, the repo or `docker-compose.yml`; the repo is public at the deadline
- Set `output: "standalone"` in `next.config` so the app fits Render's free 512 MB instance
- `/api/health` checks the database too, so the uptime ping keeps both Render and Neon awake
- Use Neon, not Render's free Postgres, which expires after a few weeks and could disappear during judging
- Freeze big changes after recording the demo video, so the live site matches it
- If the free instance is too slow, switch to Render's Starter instance (about $7 a month, no sleeping); nothing else changes

## Testing

Every risk we know about has a test, and the most important ones run automatically on every push through GitHub Actions before Render deploys.

| Risk | Test | Tool | When |
| --- | --- | --- | --- |
| Seed data doesn't load or manifest is wrong | Run `data/check_data.py` and the seed script on a fresh database | GitHub Actions | Every push |
| Core features break | Unit tests for search, open-now and reminder timing; API tests for each route | Vitest | Every push |
| Demo flows break | End-to-end tests: search to call, event sign-up, each demo login, owner edit, BIA dashboard | Playwright | Every push |
| Ask Fergie makes things up | 30-question test set with known answers, plus trick questions ("best sushi in Fergie" when none exists) that must answer "I don't know" and log a missed search | Script calling the agent | Every push that touches AI code |
| Reminders don't fire | Sign up for a fake event 2 minutes out; check the message arrives; restart the container in between to prove reminders survive it | Manual + test | Daily during the event |
| Time zone bugs | Unit tests with Toronto time, including a daylight-saving change date | Vitest | Every push |
| WhatsApp or SMS fails | Send a text, voice note and poster photo to the sandbox number; check each reply | Manual | Daily, and before recording |
| Phone layout breaks | Playwright at 375 px wide; real check in Safari on iPhone and Chrome on Android | Playwright + real phones | Every push; phones daily |
| Accessibility gaps | Automated checks on key pages; Impeccable `audit` | axe + Impeccable | Before demo |
| Docker build fails on Render | Build the same Docker image in CI; deploy small changes often | GitHub Actions | Every push |
| Live site goes down | Hit `/api/health` and the home page after every deploy; uptime monitor pings every 5 minutes | Uptime monitor | Continuous |
| Secrets leak | Secret scan of the full git history before the repo goes public | gitleaks | Every push, and before going public |
| Privacy promise broken | Check logs and network requests: no IPs or personal data stored, no third-party trackers | Manual review | Before demo |
| Missed submission rule | Dry run of the submission checklist on the live URL | Manual | 6+ hours before the deadline |

**Rules**

- A failing test blocks the deploy
- Tag a known-good release before recording the video; roll back to it if anything breaks during judging
- One teammate owns testing each day, so it doesn't get skipped

**Testing day**

One full day before recording the demo is for testing only: no new features.

1. Walk through every journey in the demo script on a real iPhone and a real Android phone, on the live URL
2. Run every row of the First journey table and the WhatsApp tests by hand
3. Try to break it: wrong inputs, slow network, closing the app halfway, a container restart
4. Fix only what's broken, then tag the known-good release

## Data plan

The track's rule: **AI can write the script that gets the data. It can't write the data.** Judges re-run scripts, check checksums and spot-check sources.

| Need | Where it comes from | Kind |
| --- | --- | --- |
| Businesses, hours, sources, claims, events, board posts, news, groups, notices, review queue | `data/seed/` (93 businesses, 54 events, 221 posts, 3 news outlets) | synthetic (track's) |
| Missed-search demand signals | `data/seed/activity.csv` zero-result searches, plus live searches after launch | synthetic (track's), then live |
| Map tiles | OpenStreetMap, with attribution on the map | fetched at runtime, ODbL |
| Art for creators or the Ask Fergie guide | `data/open/met_works.json` only, crediting maker and The Met | fetched (track's), CC0 |
| Anything else we add | A script in `data/team/` that fetches open data or generates fictional data the same way every time | listed in `data/manifest.json` |

- Never add real people's personal information
- After any change: `python data/check_data.py --write-checksums`, then `python data/check_data.py` must show 0 flags
- Fergie's businesses are fictional: no scraping or automated traffic to real businesses

## Submission plan

Judging starts in `submission/SUBMISSION.md`, and judges look at the repo and live site as they were at the deadline. Fill it in as we build, not at the end.

| SUBMISSION.md section | What we put there |
| --- | --- |
| What we built, live URL, video, repo, integrity | Two-sentence pitch; links; "Confirmed" on integrity |
| Demo logins | What a judge should try as each role (board post, queue approval, Bannock Bakehouse edit) |
| How to run it locally | `cp .env.example .env`, `docker compose up`, open localhost |
| Core features checklist | Where to see C1–C5, with video timestamps |
| Modules | The two modules only |
| Data | Datasets table and the last line of `check_data.py` |
| Principles | The principles table and the harm table from this PRD, plus the tracking decision and why |
| Key decisions and tradeoffs | Docker on Render with Neon Postgres (free); WhatsApp sandbox; counts-only tracking; dropped sponsored events |
| What's not done | Honest list of gaps and mocked parts (e.g. email shown on screen, payments tracked not charged) |
| How we used AI | Claude Code, Impeccable, Claude API; where we overruled it |
| Work we didn't make | Libraries, Impeccable (Apache 2.0), OpenStreetMap (ODbL), Met works (CC0), fonts, with licenses |
| Bounties | The three claimed, with evidence and video timestamps |

Everything the team writes is licensed MIT No Attribution by default; keep it that way.

## Build plan

Event dates aren't in the brief, so this runs by phase. Deploy early and keep the live URL working the whole time.

1. **Kickoff:** copy the official repo with GitHub's "Use this template" to keep it private during the event (forks stay public; it must be public by the deadline); run the AGENTS.md process (play back the brief, explore, agree a plan, explicit go-ahead) and paste this PRD's scope into its Team directives; lock scope; deploy a hello-world to the live URL
2. **Core:** the First journey end to end on the live URL, then the rest of the core: directory, business pages, search, events, three demo logins
3. **Bet 1:** JSON-LD on pages, llms.txt, MCP server, public API
4. **Bets 2 to 5:** missed-search logging and grouping, BIA dashboard, freshness checks and flags, text-a-question, weekly digest, local news feed
5. **Polish:** Impeccable `critique`, `adapt`, `clarify`, `audit`, `harden`, then `polish` (see Design section)
6. **Ship:** spend a full testing day (see Testing), then record the demo video on the live site, fill in SUBMISSION.md, make the repo public

**Solo time plan** (adjust to the real deadline; keep the last block no matter what)

| Block | Hours | Done when |
| --- | --- | --- |
| 1. Setup | 0–3 | Repo copied, hello-world live on Render, seed loaded into Postgres, demo logins work |
| 2. Directory | 3–8 | C2 search, categories, business page with hours, open now, sources and freshness; first journey works on the live URL |
| 3. Claims and queue | 8–13 | C1 server-side roles, C3 claim and verify, owner edits go live, C5 review queue |
| 4. Board | 13–17 | C4 posts, replies, review, share previews |
| Sleep |  | At least 5 hours; tired code breaks demos |
| 5. Bounties | 17–24 | JSON-LD passes the validator; MCP server and guide page; demand dashboard if time; then the WhatsApp line if still ahead |
| 6. Ship | last 6 hours | Testing pass on phone, demo video, SUBMISSION.md, repo public, `check_data.py` clean |

Use Claude Code with Impeccable for most of the code; spend your own time on decisions, testing and the submission write-up.

## Demo script and submission checklist

The video follows one Saturday in Fergie, about 3 minutes.

1. **Resident:** no login; searches "furnace repair open Saturday" and gets an answer, then taps call
2. **AI assistant:** the same question asked to Claude, answered from our MCP server with a link back
3. **Missed search:** resident searches "bike repair" and finds nothing; taps "report missing"
4. **Business owner:** demo login; confirms hours with one tap and sees "12 calls sent this month"
5. **BIA admin:** demo login; demand map shows the top real gap from the seed's activity data (for example "bike repair"), plus the freshness report
6. **Close:** swap the town config to show it runs for any town

**Core features shown in the video too** (judges walk the site as a visitor and as each demo role):

- Demo resident posts "Lost dog near the river" to the board; it shows as pending
- Demo admin approves it in the review queue, rejects a fake claim and sees a pending edit from a non-owner
- The approved post's share link previews in WhatsApp
- Demo owner edits Bannock Bakehouse's hours; the change goes live right away with a new "verified owner, today" source line
- A visitor opens a business with unknown hours and sees "Hours unknown" and a flag button, not a guess

* [ ] Live URL up for the whole judging period
* [ ] Demo video of the live site, meeting the event's rules
* [ ] Repo public by the deadline
* [ ] One-click logins: demo admin, demo resident, demo business owner
* [ ] Runs on Fergie seed data; `data/manifest.json` complete
* [ ] `submission/SUBMISSION.md` filled in, with AI-help and AI-overruled notes and links to code outside `submission/`

## Open questions and risks

| Risk or question | Fallback |
| --- | --- |
| Judges test with problems planted in the seed data (17 businesses with unknown hours, 4 pending claims, stale facts, a closed business, seasonal hours) | Handle each case on purpose ("hours unknown", "closed", "seasonal", "may be out of date") and add each to the test set |
| What fields the Fergie seed data actually has (hours? categories?) | Fill gaps from `data/open/`, listed in the manifest |
| AI judges may not run an MCP client | Also show the assistant demo in the video and expose the same data as a JSON API |
| SMS lookup needs a paid number (Vonage) | Keep the feature; demo it with a simulated text thread backed by the real search |
| LLM grouping of missed searches costs money or fails | Fall back to keyword grouping |
| Scope creep in a short event | Core + Bet 1 first; Bets 2 to 5 only after the core is live |

- [ ] Real submission deadline and video rules confirmed in the event portal?
- [ ] Event deadline and video rules from the organizers
