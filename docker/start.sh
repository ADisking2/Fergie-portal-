#!/bin/sh
set -e

# Local convenience only: docker-compose sets ALLOW_EPHEMERAL_SECRET=1 so
# `docker compose up` works without a .env. Sessions reset when the container
# restarts. Production must set AUTH_SECRET explicitly.
if [ -z "$AUTH_SECRET" ] && [ "$ALLOW_EPHEMERAL_SECRET" = "1" ]; then
  AUTH_SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  export AUTH_SECRET
  echo "start: AUTH_SECRET not set, using a random one for this run"
fi

# Retry migrate + seed a few times so a database that's still starting
# (or a slow network) doesn't take the container down.
if [ "${MIGRATE_ON_START:-true}" = "true" ]; then
  n=0
  until ./release.sh; do
    n=$((n + 1))
    if [ "$n" -ge 10 ]; then echo "start: migrate/seed failed 10 times, giving up"; exit 1; fi
    echo "start: migrate/seed failed, retrying in 3s ($n/10)"
    sleep 3
  done
fi

exec node server.js
