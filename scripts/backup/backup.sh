#!/usr/bin/env bash
# Daily database backup (ADR-0010): dump, prove the dump can be restored, encrypt.
#
#   BACKUP_DATABASE_URL=postgresql://… scripts/backup/backup.sh out/backup.cms
#
# Needs Docker and OpenSSL 3. The only file it leaves is the encrypted one. The logs of a
# public repository are public, so this prints no counts, names or addresses.
set -euo pipefail

out=${1:?usage: backup.sh <output file>}
: "${BACKUP_DATABASE_URL:?is not set}"
cert="$(cd "$(dirname "$0")" && pwd)/backup-cert.pem"
[[ -s $cert ]] || { echo "No $cert: run scripts/backup/make-key.sh first" >&2; exit 1; }

work=$(mktemp -d)
box="altamayoz-backup-$$"
cleanup() { docker rm -fv "$box" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT

# Errors from the tools can name the server, so they go to a file and not to the log.
quiet() { "$@" 2>>"$work/errors" || { echo "Failed: $step" >&2; exit 1; }; }

step="read the server version"
echo "1. $step"
export BACKUP_DATABASE_URL
major=$(quiet docker run --rm -e BACKUP_DATABASE_URL postgres:18-alpine \
  sh -c 'psql "$BACKUP_DATABASE_URL" -XAtc "SELECT current_setting('"'server_version_num'"')::int / 10000"')

# A throwaway database of the same version, in memory and with no open port.
step="start the throwaway database"
echo "2. $step (Postgres $major)"
# Where this version keeps its data (the image changed it in 18).
data=/var/lib/postgresql
[[ $major -ge 18 ]] || data=/var/lib/postgresql/data
quiet docker run -d --name "$box" --tmpfs "$data" \
  -e POSTGRES_HOST_AUTH_METHOD=trust -e BACKUP_DATABASE_URL "postgres:$major-alpine" >/dev/null
# Over TCP: the image's first start answers on the socket only, then restarts.
for _ in $(seq 60); do
  docker exec "$box" pg_isready -qh 127.0.0.1 && break
  sleep 1
done
quiet docker exec "$box" pg_isready -qh 127.0.0.1

in_box() { quiet docker exec -i "$box" sh -c "$1"; }
source_db='"$BACKUP_DATABASE_URL"'
copy_db='-h 127.0.0.1 -U postgres -d postgres'
# Login codes and sessions are not kept: after a restore everybody logs in again.
skipped="'otp_codes','refresh_tokens','device_tokens'"
# "table|rows" for every table that is kept.
counts() {
  in_box "psql $1 -XAt" <<SQL
SELECT table_name || '|' || (xpath('/row/n/text()',
  query_to_xml(format('SELECT count(*) AS n FROM public.%I', table_name), false, true, '')))[1]
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name NOT IN ($skipped)
ORDER BY table_name COLLATE "C";
SQL
}

step="dump"
echo "3. $step"
counts "$source_db" >"$work/before"
in_box "pg_dump $source_db --format=custom --schema=public --no-owner --no-privileges \
  --exclude-table-data=otp_codes --exclude-table-data=refresh_tokens \
  --exclude-table-data=device_tokens" >"$work/dump"
counts "$source_db" >"$work/after"

step="restore the dump"
echo "4. $step"
in_box "pg_restore $copy_db --clean --if-exists --exit-on-error --no-owner" <"$work/dump"
counts "$copy_db" >"$work/restored"

# Orders can arrive during the dump, so each count must be between the two readings.
step="compare the tables"
echo "5. $step"
[[ -s $work/before ]] || { echo "Failed: no tables found" >&2; exit 1; }
paste -d'|' "$work/before" "$work/after" "$work/restored" | awk -F'|' '
  { lo = $2 < $4 ? $2 : $4; hi = $2 < $4 ? $4 : $2
    if ($1 != $3 || $1 != $5 || $6 + 0 < lo + 0 || $6 + 0 > hi + 0) { print "Different: " $1; bad = 1 } }
  END { if (bad) exit 1; print "   " NR " tables match" }'

step="encrypt"
echo "6. $step"
mkdir -p "$(dirname "$out")"
quiet openssl cms -encrypt -binary -aes-256-gcm -outform DER -in "$work/dump" -out "$out" \
  -recip "$cert" -keyopt rsa_padding_mode:oaep -keyopt rsa_oaep_md:sha256
echo "Done"
