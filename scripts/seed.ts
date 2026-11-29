// Loads every file in data/seed/ into Postgres. Reads the files as they are and
// never writes to data/.
//
// Works against local Docker Postgres and Neon alike:
//   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" npm run seed
//
//   npm run seed          apply migrations, then load the seed only if the database
//                         is empty. Safe to run again: a seeded database is left
//                         alone, so nothing is duplicated and nothing is wiped.
//   npm run seed:reset    wipe every table and reload the seed. Live sign-ups, posts
//                         and edits are lost. Against a hosted database it also
//                         needs --yes:  npm run seed:reset -- --yes

import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { sql as dsql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionConfig } from "../src/db/connection";
import { runMigrations } from "../src/db/migrate";
import * as s from "../src/db/schema";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

// Use .env when DATABASE_URL isn't set in the shell (e.g. `npm run seed` after copying .env.example).
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile();
  } catch {
    /* no .env file: rely on the environment */
  }
}

const SEED_DIR = path.resolve(process.env.SEED_DIR ?? path.join(process.cwd(), "data", "seed"));
const reset = process.argv.includes("--reset");
const confirmed = process.argv.includes("--yes");

const conn = connectionConfig(process.env.DATABASE_URL ?? "");
const pg = postgres(conn.url, { max: 1, ssl: conn.ssl, prepare: conn.prepare, onnotice: () => {} });
const db = drizzle(pg, { schema: s });

const json = async (file: string): Promise<any> =>
  JSON.parse(await readFile(path.join(SEED_DIR, file), "utf8"));

// Small CSV reader: handles quoted fields, doubled quotes and CRLF.
function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push(field), (field = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field), rows.push(row), (row = []), (field = "");
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

const blank = (v: string) => (v === "" ? null : v);

// Set to the open transaction while seeding, so a failed load leaves nothing behind.
let tx: any = db;

async function insert(table: any, rows: Row[], label: string) {
  for (let i = 0; i < rows.length; i += 500) {
    await tx.insert(table).values(rows.slice(i, i + 500));
  }
  console.log(`  ${label.padEnd(18)} ${rows.length}`);
}

// Every file in data/seed/ and the loader that handles it. A new file in the
// folder without a loader stops the seed, so nothing is silently skipped.
const loaders: Record<string, () => Promise<void>> = {
  "categories.json": async () => {
    const rows = await json("categories.json");
    await insert(s.categories, rows.map((c: Row) => ({ id: c.id, name: c.name })), "categories");
  },

  "town.json": async () => {
    const t = await json("town.json");
    await insert(
      s.town,
      [
        {
          id: String(t.name).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          name: t.name,
          province: t.province,
          country: t.country,
          kind: t.kind,
          population: t.population,
          founded: t.founded,
          nickname: t.nickname,
          summary: t.summary,
          seedAnchorDate: t.seed_anchor_date,
          timezone: t.timezone,
          mapCenter: t.map_center,
          mapNote: t.map_note,
          populationNote: t.population_note,
          nearbyPlaces: t.nearby_places,
          annualEvents: t.annual_events,
          neighbourhoods: t.neighbourhoods,
        },
      ],
      "town",
    );
    await insert(
      s.places,
      t.places.map((p: Row) => ({
        id: p.id,
        name: p.name,
        kind: p.kind,
        landmark: !!p.landmark,
        description: p.description,
        address: p.address,
        lat: p.geo?.lat ?? null,
        lon: p.geo?.lon ?? null,
        accessible: p.accessible,
        capacity: p.capacity,
      })),
      "places",
    );
  },

  "users.json": async () => {
    const rows = await json("users.json");
    await insert(
      s.users,
      rows.map((u: Row) => ({
        id: u.id,
        displayName: u.display_name,
        roles: u.roles,
        email: u.email,
        passwordHash: null,
        joined: u.joined,
        bio: u.bio,
        isDemo: !!u.is_demo,
        accountStatus: u.account_status,
        profile: u.profile,
      })),
      "users",
    );
  },

  "businesses.json": async () => {
    const rows = await json("businesses.json");
    await insert(
      s.businesses,
      rows.map((b: Row) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        subcategory: b.subcategory,
        schemaType: b.schema_type,
        description: b.description,
        status: b.status,
        street: b.address?.street ?? null,
        neighbourhood: b.address?.neighbourhood ?? null,
        townName: b.address?.town ?? null,
        province: b.address?.province ?? null,
        lat: b.geo?.lat ?? null,
        lon: b.geo?.lon ?? null,
        phone: b.phone,
        website: b.website,
        bookingUrl: b.booking_url,
        social: b.social,
        hours: b.hours,
        hoursNote: b.hours_note,
        hoursExceptions: b.hours_exceptions ?? [],
        seasonal: b.seasonal,
        priceLevel: b.price_level,
        cuisine: b.cuisine,
        languages: b.languages,
        foundedYear: b.founded_year,
        history: b.history ?? [],
        areaServed: b.area_served,
        acceptingNewPatients: b.accepting_new_patients,
        credentials: b.credentials ?? [],
        payment: b.payment,
        attributes: b.attributes,
        tags: b.tags,
        ownerContent: b.owner_content,
        deals: b.deals ?? [],
        claimStatus: b.claim?.status ?? "unclaimed",
        claimOwnerUserId: b.claim?.owner_user_id ?? null,
        sources: b.sources ?? [],
        lastUpdated: b.last_updated,
        dataNote: b.data_note,
      })),
      "businesses",
    );
  },

  "business_roles.json": async () => {
    const rows = await json("business_roles.json");
    await insert(
      s.businessRoles,
      rows.map((r: Row) => ({
        userId: r.user_id,
        businessId: r.business_id,
        role: r.role,
        since: r.since,
        public: !!r.public,
      })),
      "business_roles",
    );
  },

  "business_updates.json": async () => {
    const rows = await json("business_updates.json");
    await insert(
      s.businessUpdates,
      rows.map((u: Row) => ({
        id: u.id,
        businessId: u.business_id,
        authorUserId: u.author_user_id,
        kind: u.kind,
        created: u.created,
        edited: u.edited,
        expires: u.expires,
        text: u.text,
        url: u.url,
        links: u.links ?? [],
      })),
      "business_updates",
    );
  },

  "shoutouts.json": async () => {
    const rows = await json("shoutouts.json");
    await insert(
      s.shoutouts,
      rows.map((x: Row) => ({
        id: x.id,
        authorUserId: x.author_user_id,
        businessId: x.business_id,
        status: x.status,
        text: x.text,
        created: x.created,
      })),
      "shoutouts",
    );
  },

  "groups.json": async () => {
    const rows = await json("groups.json");
    await insert(
      s.groups,
      rows.map((g: Row) => ({
        id: g.id,
        name: g.name,
        description: g.description,
        kind: g.kind,
        verification: g.verification,
        membershipPolicy: g.membership_policy,
        meets: g.meets,
        website: g.website,
        externalUrl: g.external_url,
      })),
      "groups",
    );
  },

  "memberships.json": async () => {
    const rows = await json("memberships.json");
    await insert(
      s.memberships,
      rows.map((m: Row) => ({
        userId: m.user_id,
        groupId: m.group_id,
        role: m.role,
        joined: m.joined,
        status: m.status,
      })),
      "memberships",
    );
  },

  "follows.json": async () => {
    const rows = await json("follows.json");
    await insert(
      s.follows,
      rows.map((f: Row) => ({
        userId: f.user_id,
        targetKind: f.target_kind,
        targetId: f.target_id,
        created: f.created,
        notify: f.notify,
      })),
      "follows",
    );
  },

  "events.json": async () => {
    const rows = await json("events.json");
    await insert(
      s.events,
      rows.map((e: Row) => ({
        id: e.id,
        title: e.title,
        type: e.type,
        starts: e.starts,
        ends: e.ends,
        venue: e.venue,
        locationText: e.location_text,
        organizer: e.organizer,
        performers: e.performers ?? [],
        description: e.description,
        tickets: e.tickets ?? [],
        isFree: e.is_free,
        capacity: e.capacity,
        ageRange: e.age_range,
        attendanceMode: e.attendance_mode,
        onlineUrl: e.online_url,
        recurrence: e.recurrence,
        parentEventId: e.parent_event_id,
        rsvpUrl: e.rsvp_url,
        eventStatus: e.event_status,
        previousStarts: e.previous_starts ?? [],
        moderationStatus: e.moderation_status,
        source: e.source,
      })),
      "events",
    );
  },

  "rsvps.json": async () => {
    const rows = await json("rsvps.json");
    await insert(
      s.rsvps,
      rows.map((r: Row) => ({
        userId: r.user_id,
        eventId: r.event_id,
        status: r.status,
        showMyName: !!r.show_my_name,
        created: r.created,
      })),
      "rsvps",
    );
  },

  "notices.json": async () => {
    const rows = await json("notices.json");
    await insert(
      s.notices,
      rows.map((n: Row) => ({
        id: n.id,
        kind: n.kind,
        severity: n.severity,
        issued: n.issued,
        expires: n.expires,
        resolved: n.resolved,
        street: n.street,
        neighbourhood: n.neighbourhood,
        text: n.text,
        source: n.source,
      })),
      "notices",
    );
  },

  "board_posts.json": async () => {
    const rows = await json("board_posts.json");
    await insert(
      s.boardPosts,
      rows.map((p: Row) => ({
        id: p.id,
        authorUserId: p.author_user_id,
        postingAs: p.posting_as,
        kind: p.kind,
        title: p.title,
        body: p.body,
        neighbourhood: p.neighbourhood,
        links: p.links ?? [],
        created: p.created,
        status: p.status,
        holdReason: p.hold_reason,
        reviewedBy: p.reviewed_by,
        rejectionReason: p.rejection_reason,
        replyCount: p.reply_count ?? 0,
        reactionCounts: p.reaction_counts ?? {},
      })),
      "board_posts",
    );
  },

  "replies.json": async () => {
    const rows = await json("replies.json");
    await insert(
      s.replies,
      rows.map((r: Row) => ({
        id: r.id,
        postId: r.post_id,
        parentReplyId: r.parent_reply_id,
        depth: r.depth,
        authorUserId: r.author_user_id,
        postingAs: r.posting_as,
        created: r.created,
        text: r.text,
        links: r.links ?? [],
        status: r.status,
        removalReason: r.removal_reason,
      })),
      "replies",
    );
  },

  "reactions.json": async () => {
    const rows = await json("reactions.json");
    await insert(
      s.reactions,
      rows.map((r: Row) => ({
        userId: r.user_id,
        targetKind: r.target_kind,
        targetId: r.target_id,
        kind: r.kind,
        created: r.created,
      })),
      "reactions",
    );
  },

  "review_queue.json": async () => {
    const rows = await json("review_queue.json");
    await insert(
      s.reviewQueue,
      rows.map((q: Row) => ({
        id: q.id,
        kind: q.kind,
        submittedBy: q.submitted_by,
        submitted: q.submitted,
        status: q.status,
        reviewedBy: q.reviewed_by,
        details: q.details,
        businessId: q.business_id ?? null,
        proposed: q.proposed ?? null,
        creatorId: q.creator_id ?? null,
        workId: q.work_id ?? null,
        replyId: q.reply_id ?? null,
        postId: q.post_id ?? null,
        reportCount: q.report_count ?? null,
        reasons: q.reasons ?? null,
        snapshot: q.snapshot ?? null,
        outcome: q.outcome ?? null,
        publicReason: q.public_reason ?? null,
        appeal: q.appeal ?? null,
      })),
      "review_queue",
    );
  },

  "reports.json": async () => {
    const rows = await json("reports.json");
    await insert(
      s.reports,
      rows.map((r: Row) => ({
        id: r.id,
        queueId: r.queue_id,
        targetKind: r.target_kind,
        targetId: r.target_id,
        reporterUserId: r.reporter_user_id,
        reason: r.reason,
        created: r.created,
      })),
      "reports",
    );
  },

  "news.json": async () => {
    const n = await json("news.json");
    await insert(
      s.newsOutlets,
      n.outlets.map((o: Row) => ({ id: o.id, name: o.name, kind: o.kind, website: o.website })),
      "news_outlets",
    );
    await insert(
      s.news,
      n.stories.map((st: Row) => ({
        id: st.id,
        outletId: st.outlet_id,
        published: st.published,
        section: st.section,
        bylineUserId: st.byline_user_id,
        byline: st.byline,
        headline: st.headline,
        summary: st.summary,
        url: st.url,
        about: st.about,
        mentions: st.mentions ?? [],
      })),
      "news",
    );
  },

  "creators.json": async () => {
    const rows = await json("creators.json");
    await insert(
      s.creators,
      rows.map((c: Row) => ({
        id: c.id,
        name: c.name,
        userId: c.user_id,
        discipline: c.discipline,
        bio: c.bio,
        website: c.website,
      })),
      "creators",
    );
    await insert(
      s.creatorWorks,
      rows.flatMap((c: Row) =>
        (c.works ?? []).map((w: Row) => ({
          id: w.id,
          creatorId: c.id,
          title: w.title,
          medium: w.medium,
          series: w.series,
          year: w.year,
          dimensions: w.dimensions,
          edition: w.edition,
          licence: w.licence,
          openToSellingPrints: w.open_to_selling_prints,
          priceFrom: w.price_from,
          depictsPlaceId: w.depicts_place_id,
          ownership: w.ownership,
          image: w.image,
          creditLine: w.credit_line,
        })),
      ),
      "creator_works",
    );
  },

  "activity.csv": async () => {
    const rows = parseCsv(await readFile(path.join(SEED_DIR, "activity.csv"), "utf8"));
    await insert(
      s.activity,
      rows.map((a) => ({
        timestamp: a.timestamp,
        sessionId: blank(a.session_id),
        visitorId: blank(a.visitor_id),
        userId: blank(a.user_id),
        consent: blank(a.consent),
        event: a.event,
        query: blank(a.query),
        resultsCount: a.results_count === "" ? null : Number(a.results_count),
        businessId: blank(a.business_id),
        action: blank(a.action),
        visitorRegion: blank(a.visitor_region),
        device: blank(a.device),
        referrer: blank(a.referrer),
        origin: "seed",
      })),
      "activity",
    );
  },
};

// Load order respects foreign keys.
const ORDER = [
  "categories.json",
  "town.json",
  "users.json",
  "businesses.json",
  "business_roles.json",
  "business_updates.json",
  "shoutouts.json",
  "groups.json",
  "memberships.json",
  "follows.json",
  "events.json",
  "rsvps.json",
  "notices.json",
  "board_posts.json",
  "replies.json",
  "reactions.json",
  "review_queue.json",
  "reports.json",
  "news.json",
  "creators.json",
  "activity.csv",
];

const TABLES = [
  "admin_actions", "activity", "creator_works", "creators", "news", "news_outlets", "reports", "review_queue",
  "reactions", "replies", "board_posts", "notices", "rsvps", "events", "follows", "memberships",
  "groups", "shoutouts", "business_updates", "business_roles", "businesses", "sessions", "users",
  "places", "town", "categories",
];

async function main() {
  const files = (await readdir(SEED_DIR)).filter((f) => /\.(json|csv)$/.test(f));
  const unhandled = files.filter((f) => !loaders[f]);
  const missing = ORDER.filter((f) => !files.includes(f));
  if (unhandled.length) throw new Error(`No loader for seed file(s): ${unhandled.join(", ")}`);
  if (missing.length) throw new Error(`Seed file(s) missing from ${SEED_DIR}: ${missing.join(", ")}`);

  if (reset && !conn.isLocal && !confirmed) {
    throw new Error(
      `seed: --reset would wipe ${conn.host}, including live sign-ups and posts. Re-run with --yes if you mean it.`,
    );
  }

  await runMigrations(pg);
  console.log(`seed: migrations up to date on ${conn.host}`);

  let loaded = false;
  await db.transaction(async (t) => {
    tx = t;
    // One seeder at a time, even if two are started together.
    await t.execute(dsql`select pg_advisory_xact_lock(4202611)`);
    if (!reset) {
      const [{ n }] = (await t.execute(dsql`select count(*)::int as n from town`)) as unknown as [{ n: number }];
      if (n > 0) return;
    }
    console.log(`seed: ${reset ? "wiping and reloading" : "loading"} ${files.length} files from ${SEED_DIR}`);
    await t.execute(dsql.raw(`truncate ${TABLES.join(", ")} restart identity cascade`));
    for (const file of ORDER) await loaders[file]();
    loaded = true;
  });
  if (!loaded) {
    console.log("seed: database already has the seed, nothing to do (use seed:reset to start over)");
    return;
  }
  console.log("seed: done");
}

try {
  await main();
} finally {
  await pg.end();
}
