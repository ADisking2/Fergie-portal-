# syntax=docker/dockerfile:1

# ---- 1. Install dependencies ----
FROM node:24-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# ---- 2. Build the app and bundle the migrate/seed scripts ----
FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && npm run build:scripts

# ---- 3. Small runtime image ----
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs

COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/dist/scripts ./dist/scripts
COPY --from=build --chown=nextjs:nodejs /app/drizzle ./drizzle
# Seed files are copied read-only into the image; the seed script only reads them.
COPY --from=build /app/data/seed ./data/seed
COPY --chown=nextjs:nodejs docker/start.sh docker/release.sh ./
RUN chmod +x start.sh release.sh

USER nextjs
EXPOSE 3000
CMD ["./start.sh"]
