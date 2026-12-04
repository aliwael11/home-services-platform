#!/bin/sh
# Vercel build for staging (ADR-0009): the same steps as docker-start.sh, but at build time,
# because a Vercel Function has no start script. Vercel then compiles src/main.ts itself.
set -e
PATH="$PWD/node_modules/.bin:$PWD/../../node_modules/.bin:$PATH"

prisma generate
prisma migrate deploy

# Both seeds only add what is missing, so every deploy is safe.
if [ "$APP_ENV" = "staging" ]; then
  tsx prisma/seed.ts
  tsx prisma/demo-seed.ts
fi
