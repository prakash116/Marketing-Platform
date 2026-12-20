#!/usr/bin/env bash
# Full backup of the local dev database (schema + data) as a pg_dump custom-format archive.
#
#   bash scripts/db/backup.sh                 → backups/aurevia-YYYYMMDD-HHMMSS.dump
#   bash scripts/db/backup.sh path/to/out.dump
#   DB_NAME=aurevia_test bash scripts/db/backup.sh
#
# Runs pg_dump inside the compose postgres container, so nothing needs to be installed on the host.
# The archive restores with scripts/db/restore.sh. backups/ is git-ignored: share dumps out of band,
# they contain user data.
set -euo pipefail

cd "$(dirname "$0")/../.."
CONTAINER="${PG_CONTAINER:-aurevia-postgres-1}"
DB_USER="${DB_USER:-aurevia}"
DB_NAME="${DB_NAME:-aurevia}"
OUT="${1:-backups/${DB_NAME}-$(date +%Y%m%d-%H%M%S).dump}"

if ! docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q true; then
  echo "postgres container '$CONTAINER' is not running. Start it with: docker compose up -d postgres" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")"
# -Fc: compressed custom format (needed for pg_restore --clean / selective restore)
# --no-owner --no-privileges: restores under whatever role the other machine uses
docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc --no-owner --no-privileges > "$OUT"

MIGRATION=$(docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -Atc \
  "select migration_name from _prisma_migrations where finished_at is not null order by finished_at desc limit 1")
SIZE=$(du -h "$OUT" | cut -f1)
echo "backup written: $OUT ($SIZE)"
echo "latest applied migration: $MIGRATION"
