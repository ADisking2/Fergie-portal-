#!/bin/sh
# Bring the database up to date before the app starts.
# - Always: apply migrations (safe to repeat).
# - SEED_ON_START=true (docker-compose only): also load the seed if the
#   database is empty. On Render the seed is loaded once from a laptop instead.
set -e
if [ "${SEED_ON_START:-false}" = "true" ]; then
  node dist/scripts/seed.js
else
  node dist/scripts/migrate.js
fi
