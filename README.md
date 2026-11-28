# Aurevia backend

This is a pnpm + Turborepo monorepo for the Aurevia marketplace backend. The Next.js web app lives in its own repo
(`Marketing-Platform-Frontend`) and can use `@aurevia/shared` for the same types and Zod schemas.

```
apps/api/                NestJS 11 API (see apps/api/README.md)
packages/shared/         ApiResponse types, UserRole, Zod schemas, formatINR, IST helpers (tsup: ESM + CJS)
packages/eslint-config/  shared flat ESLint config (type-aware)
packages/tsconfig/       shared tsconfig bases
docker/                  api.Dockerfile, entrypoint, postgres init
deploy/                  production compose (EC2 t4g.small), nginx, env templates
.github/workflows/       api-ci (lint → typecheck → unit → e2e → build), api-deploy (manual)
docker-compose.yml       local dev: postgres, redis, minio, mailpit
```

## Quick start

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
docker compose up -d
pnpm db:migrate && pnpm db:seed
pnpm --filter api dev
```

## Scripts (root)

| Script                                                    | What it does               |
| --------------------------------------------------------- | -------------------------- |
| `pnpm dev`                                                | All packages in watch mode |
| `pnpm build` / `lint` / `typecheck` / `test` / `test:e2e` | Run through Turborepo      |
| `pnpm format`                                             | Prettier                   |
| `pnpm db:migrate` / `db:seed` / `db:studio`               | Prisma, run in `apps/api`  |
