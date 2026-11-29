CREATE TABLE "activity" (
	"id" serial PRIMARY KEY NOT NULL,
	"timestamp" timestamp NOT NULL,
	"session_id" text,
	"visitor_id" text,
	"user_id" text,
	"consent" text,
	"event" text NOT NULL,
	"query" text,
	"results_count" integer,
	"business_id" text,
	"action" text,
	"visitor_region" text,
	"device" text,
	"referrer" text
);
--> statement-breakpoint
CREATE TABLE "board_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"author_user_id" text NOT NULL,
	"posting_as" jsonb,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"neighbourhood" text,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created" timestamp NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"hold_reason" text,
	"reviewed_by" text,
	"rejection_reason" text,
	"reply_count" integer DEFAULT 0 NOT NULL,
	"reaction_counts" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"business_id" text NOT NULL,
	"role" text NOT NULL,
	"since" text,
	"public" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_updates" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"author_user_id" text,
	"kind" text NOT NULL,
	"created" timestamp NOT NULL,
	"edited" timestamp,
	"expires" timestamp,
	"text" text NOT NULL,
	"url" text,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "businesses" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"subcategory" text,
	"schema_type" jsonb NOT NULL,
	"description" text,
	"status" text NOT NULL,
	"street" text,
	"neighbourhood" text,
	"town_name" text,
	"province" text,
	"lat" double precision,
	"lon" double precision,
	"phone" text,
	"website" text,
	"booking_url" text,
	"social" jsonb,
	"hours" jsonb,
	"hours_note" text,
	"hours_exceptions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seasonal" jsonb,
	"price_level" text,
	"cuisine" text[],
	"languages" text[],
	"founded_year" integer,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"area_served" text,
	"accepting_new_patients" boolean,
	"credentials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"payment" text[],
	"attributes" jsonb,
	"tags" text[],
	"owner_content" jsonb,
	"deals" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"claim_status" text DEFAULT 'unclaimed' NOT NULL,
	"claim_owner_user_id" text,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"last_updated" date,
	"data_note" text
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_works" (
	"id" text PRIMARY KEY NOT NULL,
	"creator_id" text NOT NULL,
	"title" text NOT NULL,
	"medium" text,
	"series" text,
	"year" integer,
	"dimensions" text,
	"edition" text,
	"licence" text,
	"open_to_selling_prints" boolean,
	"price_from" integer,
	"depicts_place_id" text,
	"ownership" text,
	"image" text,
	"credit_line" text
);
--> statement-breakpoint
CREATE TABLE "creators" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"user_id" text,
	"discipline" text,
	"bio" text,
	"website" text
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"type" text,
	"starts" timestamp with time zone NOT NULL,
	"ends" timestamp with time zone,
	"venue" jsonb,
	"location_text" text,
	"organizer" jsonb,
	"performers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"description" text,
	"tickets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_free" boolean,
	"capacity" integer,
	"age_range" jsonb,
	"attendance_mode" text,
	"online_url" text,
	"recurrence" jsonb,
	"parent_event_id" text,
	"rsvp_url" text,
	"event_status" text DEFAULT 'scheduled' NOT NULL,
	"previous_starts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"moderation_status" text DEFAULT 'pending' NOT NULL,
	"source" text
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"target_kind" text NOT NULL,
	"target_id" text NOT NULL,
	"created" date,
	"notify" text
);
--> statement-breakpoint
CREATE TABLE "groups" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"kind" text,
	"verification" text,
	"membership_policy" text,
	"meets" jsonb,
	"website" text,
	"external_url" text
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"user_id" text NOT NULL,
	"group_id" text NOT NULL,
	"role" text NOT NULL,
	"joined" date,
	"status" text NOT NULL,
	CONSTRAINT "memberships_user_id_group_id_pk" PRIMARY KEY("user_id","group_id")
);
--> statement-breakpoint
CREATE TABLE "news" (
	"id" text PRIMARY KEY NOT NULL,
	"outlet_id" text NOT NULL,
	"published" date NOT NULL,
	"section" text,
	"byline_user_id" text,
	"byline" text,
	"headline" text NOT NULL,
	"summary" text,
	"url" text,
	"about" jsonb,
	"mentions" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "news_outlets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text,
	"website" text
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"severity" text,
	"issued" timestamp NOT NULL,
	"expires" timestamp,
	"resolved" timestamp,
	"street" text,
	"neighbourhood" text,
	"text" text NOT NULL,
	"source" text
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"landmark" boolean DEFAULT false NOT NULL,
	"description" text,
	"address" jsonb,
	"lat" double precision,
	"lon" double precision,
	"accessible" text,
	"capacity" integer
);
--> statement-breakpoint
CREATE TABLE "reactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"target_kind" text NOT NULL,
	"target_id" text NOT NULL,
	"kind" text NOT NULL,
	"created" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "replies" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"parent_reply_id" text,
	"depth" integer DEFAULT 1 NOT NULL,
	"author_user_id" text NOT NULL,
	"posting_as" jsonb,
	"created" timestamp NOT NULL,
	"text" text NOT NULL,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'visible' NOT NULL,
	"removal_reason" text
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY NOT NULL,
	"queue_id" text,
	"target_kind" text NOT NULL,
	"target_id" text NOT NULL,
	"reporter_user_id" text,
	"reason" text NOT NULL,
	"created" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_queue" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"submitted_by" text,
	"submitted" timestamp NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewed_by" text,
	"details" text,
	"business_id" text,
	"proposed" jsonb,
	"creator_id" text,
	"work_id" text,
	"reply_id" text,
	"post_id" text,
	"report_count" integer,
	"reasons" jsonb,
	"snapshot" text,
	"outcome" text,
	"public_reason" text,
	"appeal" jsonb
);
--> statement-breakpoint
CREATE TABLE "rsvps" (
	"user_id" text NOT NULL,
	"event_id" text NOT NULL,
	"status" text NOT NULL,
	"show_my_name" boolean DEFAULT false NOT NULL,
	"created" date,
	CONSTRAINT "rsvps_user_id_event_id_pk" PRIMARY KEY("user_id","event_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shoutouts" (
	"id" text PRIMARY KEY NOT NULL,
	"author_user_id" text,
	"business_id" text NOT NULL,
	"status" text NOT NULL,
	"text" text NOT NULL,
	"created" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "town" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"province" text NOT NULL,
	"country" text NOT NULL,
	"kind" text,
	"population" integer,
	"founded" integer,
	"nickname" text,
	"summary" text,
	"seed_anchor_date" date,
	"timezone" text NOT NULL,
	"map_center" jsonb,
	"map_note" text,
	"population_note" text,
	"nearby_places" jsonb,
	"annual_events" jsonb,
	"neighbourhoods" jsonb
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"roles" text[] DEFAULT '{}' NOT NULL,
	"email" text,
	"password_hash" text,
	"joined" date,
	"bio" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"account_status" text DEFAULT 'active' NOT NULL,
	"profile" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "board_posts" ADD CONSTRAINT "board_posts_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_roles" ADD CONSTRAINT "business_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_roles" ADD CONSTRAINT "business_roles_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_updates" ADD CONSTRAINT "business_updates_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_updates" ADD CONSTRAINT "business_updates_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_categories_id_fk" FOREIGN KEY ("category") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_claim_owner_user_id_users_id_fk" FOREIGN KEY ("claim_owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creator_works" ADD CONSTRAINT "creator_works_creator_id_creators_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_outlet_id_news_outlets_id_fk" FOREIGN KEY ("outlet_id") REFERENCES "public"."news_outlets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "replies_post_id_board_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."board_posts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replies" ADD CONSTRAINT "replies_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_queue_id_review_queue_id_fk" FOREIGN KEY ("queue_id") REFERENCES "public"."review_queue"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_queue" ADD CONSTRAINT "review_queue_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvps" ADD CONSTRAINT "rsvps_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoutouts" ADD CONSTRAINT "shoutouts_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shoutouts" ADD CONSTRAINT "shoutouts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_event_idx" ON "activity" USING btree ("event");--> statement-breakpoint
CREATE INDEX "board_posts_status_created_idx" ON "board_posts" USING btree ("status","created");--> statement-breakpoint
CREATE INDEX "business_roles_user_idx" ON "business_roles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "business_roles_business_idx" ON "business_roles" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "businesses_category_idx" ON "businesses" USING btree ("category");--> statement-breakpoint
CREATE INDEX "events_starts_idx" ON "events" USING btree ("starts");--> statement-breakpoint
CREATE INDEX "reactions_target_idx" ON "reactions" USING btree ("target_kind","target_id");--> statement-breakpoint
CREATE INDEX "replies_post_idx" ON "replies" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "review_queue_status_idx" ON "review_queue" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");