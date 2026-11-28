# Running and deploying Fergie

## How it fits together

| Where | App | Database | Seed |
| --- | --- | --- | --- |
| Your laptop | `docker compose up` (app container) | Its own Postgres container | Loaded automatically on first start |
| Live | Render builds the `Dockerfile` from GitHub on every push to `main` | Neon Postgres, via `DATABASE_URL` | Loaded once from your laptop with `npm run seed` |

The app applies database migrations every time it starts, so a new deploy never needs a manual migration step.

## Local

```bash
docker compose up --build
# open http://localhost:3000
```

No `.env`, Render or Neon needed. To start over with a clean seed: `docker compose down -v && docker compose up`.

## Live: one-time setup

### 1. Neon (database)

1. Sign in at neon.tech and create a project. Pick the region closest to your Render region (for example AWS US East 2 (Ohio) with Render's Ohio).
2. On the project dashboard, choose **Connect**, keep **Connection pooling** on, and copy the connection string. It looks like
   `postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require&channel_binding=require`
3. Keep it somewhere private. Never paste it into the repo.

### 2. Load the seed into Neon (from your laptop, once)

From the repo root, with dependencies installed (`npm install`):

```bash
DATABASE_URL='postgresql://...neon.tech/neondb?sslmode=require&channel_binding=require' npm run seed
```

Use single quotes: the string contains `&`. The script creates the tables, then loads all 21 files in `data/seed/`. Running it again is safe: it sees the seed is already there and does nothing.

To wipe Neon and reload the seed (this deletes live sign-ups, posts and edits):

```bash
DATABASE_URL='...' npm run seed:reset -- --yes
```

### 3. Render (app)

1. Merge your work into `main` and push it to GitHub.
2. At dashboard.render.com: **New** > **Web Service** > connect GitHub and choose this repository.
3. Settings:
   - **Branch:** `main`
   - **Language:** Docker (Render finds the `Dockerfile` at the repo root)
   - **Instance type:** Free
   - **Health Check Path** (under Advanced): `/api/health`
   - **Auto-Deploy:** On Commit
4. **Environment variables:**
   - `DATABASE_URL`: the Neon string from step 1
   - `AUTH_SECRET`: a long random string (`openssl rand -hex 32`), or use Render's **Generate** button
   - `SITE_URL`: your Render URL, e.g. `https://fergie.onrender.com` (add after the first deploy shows the URL; used for share previews)
5. **Create Web Service.** The first build takes a few minutes. The log ends with `start: listening on 0.0.0.0:10000` and `Ready`.
6. Check `https://<your-app>.onrender.com/api/health` returns `{"ok":true}`, then run the end-to-end check from your laptop:

   ```bash
   BASE_URL=https://<your-app>.onrender.com npm run smoke
   ```

   It signs in with each demo button and checks search, business and event pages, JSON-LD, the MCP server and the role checks. It identifies itself, so it doesn't count as visits.

### 4. UptimeRobot (keep it awake)

Render's free instance sleeps after 15 minutes without traffic, and Neon suspends when idle. A ping every 5 minutes keeps both awake.

1. Sign in at uptimerobot.com > **New monitor**.
2. **Monitor type:** HTTP(s). **URL:** `https://<your-app>.onrender.com/api/health`. **Interval:** 5 minutes.
3. Add your email as the alert contact and save.

`/api/health` runs a real database query, so it returns `503` (and UptimeRobot alerts you) if Neon is unreachable.

Free-tier limits change, so check them on Render's and Neon's pricing pages. Keeping Neon awake around the clock uses compute hours every hour of the month. Watch Neon's **Usage** page after the first day.
