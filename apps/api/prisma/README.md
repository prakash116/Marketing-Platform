# Database (Prisma + PostgreSQL 16)

Run these from the repo root (they proxy to `apps/api`), with `docker compose up -d` running.
Prisma reads `DATABASE_URL` from `apps/api/.env`.

| Task                           | Command                       | Notes                                                                                                                                          |
| ------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Create/apply migrations in dev | `pnpm db:migrate`             | Runs `prisma migrate dev`. After editing `schema.prisma`, it asks for a migration name and generates SQL in `migrations/`. Commit that folder. |
| Seed lookup data + settings    | `pnpm db:seed`                | Idempotent: every row is an upsert. Settings are only created, never overwritten.                                                              |
| Browse data                    | `pnpm db:studio`              | Prisma Studio on http://localhost:5555                                                                                                         |
| Apply migrations in prod       | `pnpm --filter api db:deploy` | `prisma migrate deploy`. The Docker entrypoint runs this on every container start.                                                             |
| Reset the dev DB               | `pnpm --filter api db:reset`  | **Drops all data**, re-applies migrations and re-seeds. Dev only.                                                                              |

## Conventions

- Model names are PascalCase in Prisma, and tables/columns are `snake_case` via `@@map` / `@map`.
- Ids are `cuid()`. Every table has `created_at` / `updated_at` (`timestamptz`, UTC).
- Every foreign key has an index.
- Money is stored as integer **paise** (`Int`, or `BigInt` for totals), never floats.
- Users are soft-deleted (`deleted_at`). Filter `deletedAt: null` in queries.
- Feature tables are added in the migration of the module that owns them. Don't pile them into one big migration.

## Tests

`pnpm test:e2e` uses a separate database, `aurevia_test`, on the same server. Global setup drops
and recreates its `public` schema, then runs `prisma migrate deploy`. It refuses to touch any
database whose name doesn't end in `_test`.

## Moving the database to another machine

`pnpm db:backup` writes a full `pg_dump` archive to `backups/` (git-ignored), `pnpm db:restore <file>`
loads it and applies any newer migrations. Step-by-step instructions, including the empty-database
path, are in [docs/db-handoff.md](../../../docs/db-handoff.md).
