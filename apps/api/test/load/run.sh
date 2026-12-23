#!/usr/bin/env bash
# Load test on this machine: its own database (altamayoz_load, created again on every run)
# and its own API on port 3100, built as in production. Needs k6 and the Docker database.
set -euo pipefail
cd "$(dirname "$0")/../.."

local_url=$(grep '^DATABASE_URL=' .env | cut -d= -f2- | tr -d '"')
export DATABASE_URL=$(sed -E 's#/altamayoz(\?|$)#/altamayoz_load\1#' <<<"$local_url")
[[ $DATABASE_URL == *localhost*/altamayoz_load* ]] || { echo 'Local database only' >&2; exit 1; }
sql() { docker exec -i altamayoz-db sh -c "psql -qAt -v ON_ERROR_STOP=1 -U \"\$POSTGRES_USER\" -d $1"; }

sql postgres <<<'DROP DATABASE IF EXISTS altamayoz_load WITH (FORCE);'
sql postgres <<<'CREATE DATABASE altamayoz_load;'
export ADMIN_EMAIL=load@altamayoz.test ADMIN_PASSWORD=$(openssl rand -hex 16)
npx prisma migrate deploy >/dev/null
npx prisma db seed >/dev/null
sql altamayoz_load <test/load/data.sql

export JWT_SECRET=$(openssl rand -hex 32) OTP_PEPPER=$(openssl rand -hex 32)
npm run -s build
NODE_ENV=production APP_ENV=staging PORT=3100 node dist/src/main >"${LOAD_LOG:-/dev/null}" 2>&1 &
trap "kill $!" EXIT
curl -sf --retry 20 --retry-connrefused --retry-delay 1 -o /dev/null http://localhost:3100/api/v1/health

BASE_URL=http://localhost:3100/api/v1 \
  ADMIN_ID=$(sql altamayoz_load <<<"SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1") \
  k6 run --no-usage-report --quiet --include-system-env-vars "$@" test/load/api.js
