#!/bin/sh
set -e

# Local convenience only: docker-compose sets ALLOW_EPHEMERAL_SECRET=1 so
# `docker compose up` works without a .env. Sessions reset when the container
# restarts. Production (Render) must set AUTH_SECRET.
if [ -z "$AUTH_SECRET" ] && [ "$ALLOW_EPHEMERAL_SECRET" = "1" ]; then
  AUTH_SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  export AUTH_SECRET
  echo "start: AUTH_SECRET not set, using a random one for this run"
fi

# Retry a few times so a database that's still starting (local) or waking
# up (Neon) doesn't take the container down.
if [ "${MIGRATE_ON_START:-true}" = "true" ]; then
  n=0
  until ./prepare-db.sh; do
    n=$((n + 1))
    if [ "$n" -ge 10 ]; then echo "start: database setup failed 10 times, giving up"; exit 1; fi
    echo "start: database setup failed, retrying in 3s ($n/10)"
    sleep 3
  done
fi

# Listen on every interface, on the port the platform gives us (Render sets
# PORT; it may also set HOSTNAME to the container name, which Next.js would
# otherwise bind to).
export HOSTNAME=0.0.0.0
export PORT="${PORT:-3000}"
echo "start: listening on 0.0.0.0:$PORT"
exec node server.js
