#!/bin/sh
# One-shot: load a plain-SQL pg_dump (scripts/db/backup.sh writes the custom format; this one is
# for the `pg_dump` text output in backup/) into the compose postgres, then exit so the api can
# start and run `prisma migrate deploy` on top of it.
#
#   BACKUP_FILE    path inside the container (default: newest *.sql under /backup)
#   FORCE_RESTORE  "true" wipes schema public and reloads even if the database already has data
#
# Runs with the postgres:16-alpine image, so psql matches the server. The dump uses \restrict,
# which needs psql >= 16.10.
set -eu

: "${PGHOST:=postgres}"
: "${PGUSER:=aurevia}"
: "${PGDATABASE:=aurevia}"
: "${FORCE_RESTORE:=false}"
export PGHOST PGUSER PGDATABASE

if [ -z "${BACKUP_FILE:-}" ]; then
  BACKUP_FILE=$(ls -1 /backup/*.sql 2>/dev/null | sort | tail -n 1 || true)
fi
if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
  echo "[restore] no backup file found (BACKUP_FILE=${BACKUP_FILE:-unset}); nothing to do" >&2
  exit 1
fi

echo "[restore] waiting for $PGHOST ..."
i=0
until pg_isready -q; do
  i=$((i + 1))
  [ "$i" -gt 60 ] && { echo "[restore] postgres not ready after 60s" >&2; exit 1; }
  sleep 1
done

has_data=$(psql -Atc "select count(*) from information_schema.tables where table_schema='public' and table_name='_prisma_migrations'")
if [ "$has_data" = "1" ] && [ "$FORCE_RESTORE" != "true" ]; then
  echo "[restore] $PGDATABASE already has a schema; skipping (set FORCE_RESTORE=true to reload)"
  exit 0
fi

echo "[restore] resetting schema public in $PGDATABASE"
psql -v ON_ERROR_STOP=1 -q -c "drop schema if exists public cascade; create schema public;"

echo "[restore] loading $BACKUP_FILE"
psql -v ON_ERROR_STOP=1 -q -f "$BACKUP_FILE" >/dev/null

echo "[restore] done. migrations recorded in the dump:"
psql -Atc "select '  '||migration_name from _prisma_migrations order by migration_name"
echo "[restore] rows:"
psql -Atc "select '  '||relname||': '||n_live_tup from pg_stat_user_tables where n_live_tup>0 order by relname"
