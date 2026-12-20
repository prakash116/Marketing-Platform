# Database setup on another machine

Everything the second developer needs to get the same PostgreSQL state as the original machine.
Two options: start empty and let migrations + seeds build the schema, or restore a full dump
(schema **and** data) that the first developer shares with you.

## Prerequisites (once)

- Node 24 (`nvm use` reads `.nvmrc`), pnpm 11, Docker Desktop.
- `pnpm install` at the repo root.
- `cp apps/api/.env.example apps/api/.env` and `cp apps/web/.env.example apps/web/.env` if present;
  the defaults match `docker-compose.yml` (`postgresql://aurevia:aurevia@localhost:5432/aurevia`).
- `docker compose up -d postgres redis minio minio-init` – Postgres 16 on :5432, plus the
  `aurevia_test` database that `pnpm test:e2e` uses (created by `docker/postgres/init`).

## Option A – empty database from migrations

```bash
pnpm db:deploy      # prisma migrate deploy: applies apps/api/prisma/migrations in order
pnpm db:seed        # lookup data (categories, cities, creator types) + default settings
pnpm db:seed:dev    # optional demo users / creators / jobs for local development
```

`prisma migrate deploy` is also what the API Docker image runs on every start, so this path is
exactly what staging/production does. Use `pnpm db:migrate` (`prisma migrate dev`) only when you
change `schema.prisma` and need a new migration file; commit the generated folder.

## Option B – restore a full backup

On the machine that has the data:

```bash
pnpm db:backup                      # → backups/aurevia-YYYYMMDD-HHMMSS.dump (~300 KB today)
```

Send the `.dump` file privately (it contains user accounts, messages, payments). `backups/` is
git-ignored on purpose; never commit a dump.

On the receiving machine, with the compose Postgres running:

```bash
pnpm db:restore backups/aurevia-20261220-120313.dump
```

What the restore does:

1. Drops and recreates schema `public` in the `aurevia` database (all local data is lost).
2. `pg_restore` of the archive (schema, data, indexes, the `_prisma_migrations` history).
3. `prisma migrate deploy`, so any migrations committed after the dump was taken are applied.
4. Prints row counts per table.

To restore into a different database instead of `aurevia`, prefix with `DB_NAME=...`; the script
creates it if needed and points Prisma at it for the migrate step.

Both scripts run `pg_dump` / `pg_restore` **inside** the `aurevia-postgres-1` container, so no
PostgreSQL client tools are needed on the host. Override the container name with `PG_CONTAINER`.

## What is not in the dump

- **Uploaded media.** Files live in MinIO (bucket in `docker-compose.yml`), the database only has
  their keys. After a restore, media rows point at objects that do not exist locally; the UI shows
  placeholders. Copy the MinIO data volume or re-upload if you need the actual files.
- **Redis** (queues, sessions, rate-limit counters). Nothing to migrate; it rebuilds itself.
- **`aurevia_test`.** The e2e global setup drops and recreates it on every run.

## Verifying

```bash
docker exec aurevia-postgres-1 psql -U aurevia -d aurevia -Atc \
  "select migration_name from _prisma_migrations order by finished_at desc limit 1"
pnpm --filter @aurevia/api test:e2e   # uses aurevia_test, leaves aurevia untouched
```

The latest migration should match the newest folder in `apps/api/prisma/migrations/`.
