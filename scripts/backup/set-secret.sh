#!/usr/bin/env bash
# Puts the backup user's database address in GitHub's secrets, after checking that it works
# and can only read. Run it after making backup_reader (docs/06-operations/backups.md).
# Nothing you paste is shown or saved on this computer. Needs Docker and a logged-in gh.
set -euo pipefail

echo "1. Paste the connection string from Neon's Connect window, then press Enter. Nothing shows."
read -rs address
echo "2. Paste the password of backup_reader, then press Enter. Nothing shows."
read -rs password

# Neon can copy it as: psql 'postgresql://user:password@host/database?options'
address=$(printf '%s' "$address" | sed -E "s/^[[:space:]]*(psql[[:space:]]+)?['\"]?//; s/['\"]?[[:space:]]*$//")
password=$(printf '%s' "$password" | tr -d '[:space:]')
[[ $address =~ ^postgres(ql)?://[^@]+@([^@/]+/.+)$ ]] || { echo "That is not a full connection string. Nothing was changed." >&2; exit 1; }
place=${BASH_REMATCH[2]}
[[ $password =~ ^[A-Za-z0-9]{16,}$ ]] || { echo "The password must be 16 or more letters and numbers. Nothing was changed." >&2; exit 1; }
# pg_dump needs the direct address, not the pooled one.
export BACKUP_DATABASE_URL="postgresql://backup_reader:$password@${place/-pooler./.}"

echo "3. Trying it"
errors=$(mktemp)
trap 'rm -f "$errors"' EXIT
query="SELECT count(*), count(*) FILTER (WHERE has_table_privilege(oid, 'SELECT')),
  count(*) FILTER (WHERE has_table_privilege(oid, 'INSERT, UPDATE, DELETE, TRUNCATE'))
  FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'"
if ! result=$(docker run --rm -i -e BACKUP_DATABASE_URL postgres:18-alpine \
  sh -c 'psql "$BACKUP_DATABASE_URL" -XAt -F " " -v ON_ERROR_STOP=1' <<<"$query" 2>"$errors"); then
  # Only the kind of problem: the full message names the server.
  case $(<"$errors") in
    *"password authentication failed"*) why="Neon refused the password: it is not the one backup_reader was made with, or that user is not in this project" ;;
    *"translate host name"*) why="the server's name in the address is wrong" ;;
    *"database "*"does not exist"*) why="the database's name in the address is wrong" ;;
    *"permission denied"*) why="the user may not read this database" ;;
    *[Dd]"ocker daemon"*) why="Docker is not running" ;;
    *) why="no connection to the database" ;;
  esac
  echo "Failed: $why. Nothing was changed." >&2
  exit 1
fi
read -r tables readable writable <<<"$result"
if [[ $tables -eq 0 || $readable -ne $tables || $writable -ne 0 ]]; then
  echo "The user must read every table and change none: $tables tables, $readable readable, $writable writable. Nothing was changed." >&2
  exit 1
fi
echo "   It reads all $tables tables and can't change any"

echo "4. Saving it in GitHub"
printf '%s' "$BACKUP_DATABASE_URL" | gh secret set BACKUP_DATABASE_URL
echo "Done"
