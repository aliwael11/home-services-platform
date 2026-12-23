#!/usr/bin/env bash
# Opens an encrypted backup into a new local database, to look at it or to copy it back.
#
#   scripts/backup/restore.sh <backup.cms> [private key]
#
# Needs Docker and OpenSSL 3. Asks for the key's passphrase.
set -euo pipefail

file=${1:?usage: restore.sh <backup.cms> [private key]}
key=${2:-$HOME/altamayoz-backup-key.pem}
box=altamayoz-restored
port=5434

openssl version | grep -q '^OpenSSL [3-9]' || { echo "This needs OpenSSL 3 (brew install openssl)" >&2; exit 1; }
if docker container inspect "$box" >/dev/null 2>&1; then
  echo "An earlier restore is still there. Remove it first: docker rm -fv $box" >&2
  exit 1
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
[[ -s $file && -s $key ]] || { echo "The backup or the key is not there: $file, $key" >&2; exit 1; }
echo "Type the passphrase of the backup key. Nothing shows while you type."
for try in 1 2 3 4 5; do
  # The question goes to the terminal itself, so only errors land in the file.
  openssl cms -decrypt -binary -inform DER -in "$file" -inkey "$key" -out "$work/dump" 2>"$work/errors" && break
  if ! grep -q "private key" "$work/errors"; then
    echo "The key opened, but not the backup: the file is damaged, or it was locked with another key." >&2
    exit 1
  fi
  [[ $try -lt 5 ]] || { echo "Wrong passphrase, 5 times. Nothing was changed." >&2; exit 1; }
  echo "Wrong passphrase. Try again."
done

# The dump says which Postgres it came from.
major=$(docker run --rm -i postgres:18-alpine pg_restore --list <"$work/dump" |
  sed -n 's/^; *Dumped from database version: \([0-9]*\).*/\1/p')
# Where this version keeps its data (the image changed it in 18).
data=/var/lib/postgresql
[[ $major -ge 18 ]] || data=/var/lib/postgresql/data
docker run -d --name "$box" --tmpfs "$data" -p "127.0.0.1:$port:5432" \
  -e POSTGRES_HOST_AUTH_METHOD=trust "postgres:$major-alpine" >/dev/null
for _ in $(seq 60); do
  docker exec "$box" pg_isready -qh 127.0.0.1 && break
  sleep 1
done
docker exec -i "$box" pg_restore -h 127.0.0.1 -U postgres -d postgres \
  --clean --if-exists --exit-on-error --no-owner <"$work/dump"

docker exec "$box" psql -U postgres -c "
  SELECT (SELECT count(*) FROM users WHERE role = 'CUSTOMER') AS customers,
         (SELECT count(*) FROM orders) AS orders,
         (SELECT max(created_at) FROM orders) AS last_order"
echo "Restored to: postgresql://postgres@localhost:$port/postgres"
echo "It is in memory only. When you finish: docker rm -fv $box"
