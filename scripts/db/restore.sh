#!/usr/bin/env bash
# Restore a dump made by scripts/db/backup.sh into the local compose postgres, then apply any
# migrations that were added after the dump was taken.
#
#   bash scripts/db/restore.sh backups/aurevia-20261220-101500.dump
#   DB_NAME=aurevia_scratch bash scripts/db/restore.sh file.dump   # restore into another database
#
# The target database's public schema is DROPPED and recreated. Refuses to run unless the
# target is the dev database or a name you pass explicitly via DB_NAME.
set -euo pipefail

cd "$(dirname "$0")/../.."
CONTAINER="${PG_CONTAINER:-aurevia-postgres-1}"
DB_USER="${DB_USER:-aurevia}"
DB_NAME="${DB_NAME:-aurevia}"
DUMP="${1:-}"

if [ -z "$DUMP" ] || [ ! -f "$DUMP" ]; then
  echo "usage: bash scripts/db/restore.sh <file.dump>" >&2
  exit 1
fi
if ! docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true; then
  echo "postgres container '$CONTAINER' is not running. Start it with: docker compose up -d postgres" >&2
  exit 1
fi

psql() { docker exec -i "$CONTAINER" psql -U "$DB_USER" -v ON_ERROR_STOP=1 "$@"; }

# Create the database if this machine has never had it (e.g. a custom DB_NAME).
if [ "$(psql -d postgres -Atc "select 1 from pg_database where datname='$DB_NAME'")" != "1" ]; then
  psql -d postgres -c "create database \"$DB_NAME\""
fi

echo "resetting schema public in $DB_NAME ..."
psql -d "$DB_NAME" -c "drop schema if exists public cascade; create schema public;"

echo "restoring $DUMP ..."
# --no-owner/--no-privileges: the dump was taken the same way; exit-on-error keeps partial restores visible.
docker exec -i "$CONTAINER" pg_restore -U "$DB_USER" -d "$DB_NAME" --no-owner --no-privileges --exit-on-error < "$DUMP"

echo "applying migrations added since the dump ..."
if [ "$DB_NAME" = "aurevia" ]; then
  pnpm --filter @aurevia/api db:deploy
else
  DATABASE_URL="postgresql://$DB_USER:${DB_PASSWORD:-aurevia}@localhost:5432/$DB_NAME?schema=public" \
    pnpm --filter @aurevia/api db:deploy
fi

echo "done. tables with rows:"
psql -d "$DB_NAME" -Atc "select relname||': '||n_live_tup from pg_stat_user_tables where n_live_tup>0 order by relname"
