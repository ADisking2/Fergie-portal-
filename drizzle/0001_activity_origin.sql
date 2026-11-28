ALTER TABLE "activity" ADD COLUMN "origin" text DEFAULT 'live' NOT NULL;--> statement-breakpoint
CREATE INDEX "activity_query_idx" ON "activity" USING btree (lower("query"));--> statement-breakpoint
-- Every row before this migration came from data/seed/activity.csv.
UPDATE "activity" SET "origin" = 'seed';
