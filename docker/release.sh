#!/bin/sh
# Apply migrations, then load the seed if the database is empty.
# Heroku runs this in the release phase; start.sh runs it locally.
set -e
node dist/scripts/migrate.js
node dist/scripts/seed.js --if-empty
