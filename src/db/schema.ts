// Database schema for Fergie. Column names follow the seed files in data/seed/
// so the seed script can load them without reshaping. Nested, optional or
// list-of-objects fields stay as jsonb; anything we filter or join on is a column.
//
// Timestamps: seed times without an offset are Toronto local time, so they use
// `timestamp` (no time zone). Event start/end times carry an offset, so they use
// `timestamptz`.

import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const ts = (name: string) => timestamp(name, { mode: "string" });
const tstz = (name: string) => timestamp(name, { mode: "string", withTimezone: true });
const day = (name: string) => date(name, { mode: "string" });

// ---------- Town ----------

export const town = pgTable("town", {
  id: text("id").primaryKey(), // slug of the town name, e.g. "fergie"
  name: text("name").notNull(),
  province: text("province").notNull(),
  country: text("country").notNull(),
  kind: text("kind"),
  population: integer("population"),
  founded: integer("founded"),
  nickname: text("nickname"),
  summary: text("summary"),
  seedAnchorDate: day("seed_anchor_date"),
  timezone: text("timezone").notNull(),
  mapCenter: jsonb("map_center"),
  mapNote: text("map_note"),
  populationNote: text("population_note"),
  nearbyPlaces: jsonb("nearby_places"),
  annualEvents: jsonb("annual_events"),
  neighbourhoods: jsonb("neighbourhoods"),
});

export const places = pgTable("places", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  landmark: boolean("landmark").notNull().default(false),
  description: text("description"),
  address: jsonb("address"),
  lat: doublePrecision("lat"),
  lon: doublePrecision("lon"),
  accessible: text("accessible"),
  capacity: integer("capacity"),
});

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

// ---------- Users and auth ----------

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    displayName: text("display_name").notNull(),
    // Any of resident, business_owner, staff, organiser, creator, reporter, admin.
    roles: text("roles").array().notNull().default([]),
    email: text("email"), // null once an account is erased
    // Null for seed accounts: they have no password and can't sign in with one.
    passwordHash: text("password_hash"),
    joined: day("joined"),
    bio: text("bio"),
    isDemo: boolean("is_demo").notNull().default(false),
    accountStatus: text("account_status").notNull().default("active"),
    profile: jsonb("profile"),
    createdAt: tstz("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessions = pgTable("sessions", {
  // SHA-256 of the cookie token; the raw token is never stored.
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: tstz("expires_at").notNull(),
  createdAt: tstz("created_at").notNull().defaultNow(),
});

// ---------- Businesses ----------

export const businesses = pgTable(
  "businesses",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    category: text("category")
      .notNull()
      .references(() => categories.id),
    subcategory: text("subcategory"),
    schemaType: jsonb("schema_type").notNull(), // string or list of strings
    description: text("description"),
    status: text("status").notNull(), // open | closed
    street: text("street"),
    neighbourhood: text("neighbourhood"),
    townName: text("town_name"),
    province: text("province"),
    lat: doublePrecision("lat"),
    lon: doublePrecision("lon"),
    phone: text("phone"),
    website: text("website"),
    bookingUrl: text("booking_url"),
    social: jsonb("social"),
    // mon..sun -> list of [open, close]. Null means hours are unknown.
    hours: jsonb("hours"),
    hoursNote: text("hours_note"),
    hoursExceptions: jsonb("hours_exceptions").notNull().default([]),
    seasonal: jsonb("seasonal"),
    priceLevel: text("price_level"),
    cuisine: text("cuisine").array(),
    languages: text("languages").array(),
    foundedYear: integer("founded_year"),
    history: jsonb("history").notNull().default([]),
    areaServed: text("area_served"),
    acceptingNewPatients: boolean("accepting_new_patients"),
    credentials: jsonb("credentials").notNull().default([]),
    payment: text("payment").array(),
    attributes: jsonb("attributes"),
    tags: text("tags").array(),
    ownerContent: jsonb("owner_content"),
    deals: jsonb("deals").notNull().default([]),
    claimStatus: text("claim_status").notNull().default("unclaimed"), // unclaimed | pending | verified
    claimOwnerUserId: text("claim_owner_user_id").references(() => users.id),
    // [{ fields, source, as_of }]: where each fact came from, and when.
    sources: jsonb("sources").notNull().default([]),
    lastUpdated: day("last_updated"),
    dataNote: text("data_note"),
  },
  (t) => [index("businesses_category_idx").on(t.category)],
);

export const businessRoles = pgTable(
  "business_roles",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id),
    role: text("role").notNull(), // owner | manager | staff
    since: text("since"),
    public: boolean("public").notNull().default(false),
  },
  (t) => [index("business_roles_user_idx").on(t.userId), index("business_roles_business_idx").on(t.businessId)],
);

export const businessUpdates = pgTable("business_updates", {
  id: text("id").primaryKey(),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id),
  authorUserId: text("author_user_id").references(() => users.id),
  kind: text("kind").notNull(),
  created: ts("created").notNull(),
  edited: ts("edited"),
  expires: ts("expires"),
  text: text("text").notNull(),
  url: text("url"),
  links: jsonb("links").notNull().default([]),
});

export const shoutouts = pgTable("shoutouts", {
  id: text("id").primaryKey(),
  authorUserId: text("author_user_id").references(() => users.id),
  businessId: text("business_id")
    .notNull()
    .references(() => businesses.id),
  status: text("status").notNull(),
  text: text("text").notNull(),
  created: ts("created").notNull(),
});

// ---------- Groups ----------

export const groups = pgTable("groups", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  kind: text("kind"),
  verification: text("verification"),
  membershipPolicy: text("membership_policy"),
  meets: jsonb("meets"),
  website: text("website"),
  externalUrl: text("external_url"),
});

export const memberships = pgTable(
  "memberships",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    groupId: text("group_id")
      .notNull()
      .references(() => groups.id),
    role: text("role").notNull(),
    joined: day("joined"),
    status: text("status").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.groupId] })],
);

export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  targetKind: text("target_kind").notNull(), // business | group | creator | outlet
  targetId: text("target_id").notNull(),
  created: day("created"),
  notify: text("notify"),
});

// ---------- Events ----------

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    type: text("type"),
    starts: tstz("starts").notNull(),
    ends: tstz("ends"),
    venue: jsonb("venue"), // { kind: place | business, id }
    locationText: text("location_text"),
    organizer: jsonb("organizer"), // { kind: business | group | town, id }
    performers: jsonb("performers").notNull().default([]),
    description: text("description"),
    tickets: jsonb("tickets").notNull().default([]),
    isFree: boolean("is_free"),
    capacity: integer("capacity"),
    ageRange: jsonb("age_range"),
    attendanceMode: text("attendance_mode"),
    onlineUrl: text("online_url"),
    recurrence: jsonb("recurrence"),
    parentEventId: text("parent_event_id"),
    rsvpUrl: text("rsvp_url"),
    eventStatus: text("event_status").notNull().default("scheduled"),
    previousStarts: jsonb("previous_starts").notNull().default([]),
    moderationStatus: text("moderation_status").notNull().default("pending"),
    source: text("source"),
  },
  (t) => [index("events_starts_idx").on(t.starts)],
);

export const rsvps = pgTable(
  "rsvps",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id),
    status: text("status").notNull(),
    showMyName: boolean("show_my_name").notNull().default(false),
    created: day("created"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

// ---------- Town notices ----------

export const notices = pgTable("notices", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  severity: text("severity"),
  issued: ts("issued").notNull(),
  expires: ts("expires"),
  resolved: ts("resolved"),
  street: text("street"),
  neighbourhood: text("neighbourhood"),
  text: text("text").notNull(),
  source: text("source"),
});

// ---------- Community board ----------

export const boardPosts = pgTable(
  "board_posts",
  {
    id: text("id").primaryKey(),
    authorUserId: text("author_user_id")
      .notNull()
      .references(() => users.id),
    postingAs: jsonb("posting_as"),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    neighbourhood: text("neighbourhood"),
    links: jsonb("links").notNull().default([]),
    created: ts("created").notNull(),
    status: text("status").notNull().default("pending"), // pending | approved | rejected
    holdReason: text("hold_reason"),
    reviewedBy: text("reviewed_by"),
    rejectionReason: text("rejection_reason"),
    replyCount: integer("reply_count").notNull().default(0),
    reactionCounts: jsonb("reaction_counts").notNull().default({}),
    // How it was sent, when not from the website: "whatsapp".
    via: text("via"),
  },
  (t) => [index("board_posts_status_created_idx").on(t.status, t.created)],
);

export const replies = pgTable(
  "replies",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => boardPosts.id),
    parentReplyId: text("parent_reply_id"),
    depth: integer("depth").notNull().default(1),
    authorUserId: text("author_user_id")
      .notNull()
      .references(() => users.id),
    postingAs: jsonb("posting_as"),
    created: ts("created").notNull(),
    text: text("text").notNull(),
    links: jsonb("links").notNull().default([]),
    status: text("status").notNull().default("visible"),
    removalReason: text("removal_reason"),
  },
  (t) => [index("replies_post_idx").on(t.postId)],
);

export const reactions = pgTable(
  "reactions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    targetKind: text("target_kind").notNull(), // post | reply | shoutout | business_update
    targetId: text("target_id").notNull(),
    kind: text("kind").notNull(), // thanks | helpful | me_too
    created: ts("created").notNull(),
  },
  (t) => [
    index("reactions_target_idx").on(t.targetKind, t.targetId),
    // One of each reaction per person per thing.
    uniqueIndex("reactions_once_idx").on(t.userId, t.targetKind, t.targetId, t.kind),
  ],
);

// ---------- Moderation ----------

export const reviewQueue = pgTable(
  "review_queue",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    submittedBy: text("submitted_by").references(() => users.id),
    submitted: ts("submitted").notNull(),
    status: text("status").notNull().default("pending"),
    reviewedBy: text("reviewed_by"),
    reviewedAt: tstz("reviewed_at"),
    decisionNote: text("decision_note"),
    details: text("details"),
    businessId: text("business_id"),
    proposed: jsonb("proposed"),
    creatorId: text("creator_id"),
    workId: text("work_id"),
    replyId: text("reply_id"),
    postId: text("post_id"),
    reportCount: integer("report_count"),
    reasons: jsonb("reasons"),
    snapshot: text("snapshot"),
    outcome: text("outcome"),
    publicReason: text("public_reason"),
    appeal: jsonb("appeal"),
  },
  (t) => [index("review_queue_status_idx").on(t.status)],
);

// Every admin decision, with who and when, so admin power can be checked.
export const adminActions = pgTable(
  "admin_actions",
  {
    id: serial("id").primaryKey(),
    adminUserId: text("admin_user_id")
      .notNull()
      .references(() => users.id),
    action: text("action").notNull(), // e.g. claim.approve, edit.reject, post.approve, listing.edit
    targetKind: text("target_kind").notNull(),
    targetId: text("target_id").notNull(),
    note: text("note"),
    createdAt: tstz("created_at").notNull().defaultNow(),
  },
  (t) => [index("admin_actions_created_idx").on(t.createdAt)],
);

export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    queueId: text("queue_id").references(() => reviewQueue.id),
    targetKind: text("target_kind").notNull(),
    targetId: text("target_id").notNull(),
    reporterUserId: text("reporter_user_id").references(() => users.id),
    reason: text("reason").notNull(),
    created: ts("created").notNull(),
  },
  // One report per person per post or reply.
  (t) => [uniqueIndex("reports_once_idx").on(t.reporterUserId, t.targetKind, t.targetId)],
);

// ---------- News and creators ----------

export const newsOutlets = pgTable("news_outlets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind"),
  website: text("website"),
});

export const news = pgTable("news", {
  id: text("id").primaryKey(),
  outletId: text("outlet_id")
    .notNull()
    .references(() => newsOutlets.id),
  published: day("published").notNull(),
  section: text("section"),
  bylineUserId: text("byline_user_id"),
  byline: text("byline"),
  headline: text("headline").notNull(),
  summary: text("summary"),
  url: text("url"),
  about: jsonb("about"),
  mentions: jsonb("mentions").notNull().default([]),
});

export const creators = pgTable("creators", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  userId: text("user_id"),
  discipline: text("discipline"),
  bio: text("bio"),
  website: text("website"),
});

export const creatorWorks = pgTable("creator_works", {
  id: text("id").primaryKey(),
  creatorId: text("creator_id")
    .notNull()
    .references(() => creators.id),
  title: text("title").notNull(),
  medium: text("medium"),
  series: text("series"),
  year: integer("year"),
  dimensions: text("dimensions"),
  edition: text("edition"),
  licence: text("licence"),
  openToSellingPrints: boolean("open_to_selling_prints"),
  priceFrom: integer("price_from"),
  depictsPlaceId: text("depicts_place_id"),
  ownership: text("ownership"),
  image: text("image"),
  creditLine: text("credit_line"),
});

// ---------- Activity (tracked visits, from activity.csv) ----------

export const activity = pgTable(
  "activity",
  {
    id: serial("id").primaryKey(),
    timestamp: ts("timestamp").notNull(),
    sessionId: text("session_id"),
    visitorId: text("visitor_id"),
    userId: text("user_id"),
    consent: text("consent"),
    event: text("event").notNull(), // search | page_view | contact_click | share
    query: text("query"),
    resultsCount: integer("results_count"),
    businessId: text("business_id"),
    action: text("action"),
    visitorRegion: text("visitor_region"),
    device: text("device"),
    referrer: text("referrer"),
    // "seed" for rows from data/seed/activity.csv, "live" for rows this site records.
    origin: text("origin").notNull().default("live"),
  },
  (t) => [index("activity_event_idx").on(t.event), index("activity_query_idx").on(sql`lower(${t.query})`)],
);

// ---------- WhatsApp pairing ----------

// A resident's WhatsApp number, linked to their account. The number is stored
// encrypted (AES-GCM); the keyed hash is what incoming messages are matched on.
export const whatsappLinks = pgTable(
  "whatsapp_links",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id),
    numberEnc: text("number_enc").notNull(),
    numberHash: text("number_hash").notNull(),
    linkedAt: tstz("linked_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("whatsapp_links_number_idx").on(t.numberHash)],
);

// One-time pairing codes. Only a keyed hash of each code is stored.
export const whatsappCodes = pgTable(
  "whatsapp_codes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    codeHash: text("code_hash").notNull(),
    createdAt: tstz("created_at").notNull().defaultNow(),
    expiresAt: tstz("expires_at").notNull(),
    usedAt: tstz("used_at"),
  },
  (t) => [index("whatsapp_codes_hash_idx").on(t.codeHash), index("whatsapp_codes_user_idx").on(t.userId, t.createdAt)],
);

// Wrong pairing codes per sending number, so codes can't be guessed.
export const whatsappAttempts = pgTable("whatsapp_attempts", {
  numberHash: text("number_hash").primaryKey(),
  failures: integer("failures").notNull().default(0),
  windowStart: tstz("window_start").notNull(),
});
