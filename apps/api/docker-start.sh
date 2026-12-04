#!/bin/sh
# Container start (ADR-0008): apply migrations, seed staging, then run the API.
set -e
PATH="$PWD/node_modules/.bin:$PWD/../../node_modules/.bin:$PATH"

prisma migrate deploy

# Both seeds only add what is missing, so every restart is safe.
if [ "$APP_ENV" = "staging" ]; then
  node dist/prisma/seed.js
  node dist/prisma/demo-seed.js
fi

exec node dist/src/main.js
