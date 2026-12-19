# Aurevia

Monorepo for the Aurevia marketing platform: a Next.js web app, a NestJS API and the
packages they share.

## Run it locally in 5 commands

```bash
corepack enable                  # 1. pnpm, version pinned in package.json
pnpm install                     # 2. install every workspace
docker compose up -d             # 3. postgres + redis + minio (+ mailpit)
pnpm db:migrate && pnpm db:seed  # 4. schema + reference data
pnpm dev                         # 5. web :3000, api :4000, swagger :4000/docs
```

Requires **Node 24 LTS** (24.9 or newer, see `.nvmrc`) and Docker. Copy the env templates first:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Both apps validate their environment with Zod at boot, so a missing variable fails
fast with the name of the variable rather than at the first request.

## Folder map

```
aurevia/
├── apps/
│   ├── web/              @aurevia/web   — Next.js 16 App Router, Tailwind v4
│   └── api/              @aurevia/api   — NestJS 11, Prisma, BullMQ, Socket.IO
├── packages/
│   ├── shared/           @aurevia/shared        — types + Zod schemas used by web and api.
│   │                                             Plain TypeScript only: no React, no Next,
│   │                                             no Node built-ins, so React Native can use it.
│   ├── eslint-config/    @aurevia/eslint-config — flat configs: base, nest, next
│   └── tsconfig/         @aurevia/tsconfig      — base, library, nextjs, nestjs
├── docker/               Dockerfiles for the api and web images
├── deploy/               production compose file + nginx config (see deploy/README.md)
├── .github/workflows/    ci, security, deploy, pages
└── docker-compose.yml    local dev services only
```

## Commands

Everything runs from the repository root through Turborepo.

| Command           | What it does                                     |
| ----------------- | ------------------------------------------------ |
| `pnpm dev`        | web + api in watch mode                          |
| `pnpm build`      | build every package in dependency order          |
| `pnpm lint`       | ESLint, zero warnings tolerated                  |
| `pnpm typecheck`  | `tsc --noEmit` everywhere                        |
| `pnpm test`       | unit tests (Vitest for web, Jest for api/shared) |
| `pnpm test:e2e`   | Playwright for web, Jest e2e for api             |
| `pnpm format`     | Prettier write (`format:check` in CI)            |
| `pnpm db:migrate` | `prisma migrate dev`                             |
| `pnpm db:seed`    | reference data (`db:seed:dev` adds demo users)   |
| `pnpm db:studio`  | Prisma Studio                                    |
| `pnpm clean`      | drop build output, caches and `node_modules`     |

Scope any task to one app with a filter: `pnpm --filter @aurevia/web dev`.

## Where each app deploys

| App            | Target                                                          | How                                                          |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| `@aurevia/api` | EC2, behind nginx at `api.<domain>`                             | `deploy.yml` → GHCR image → `docker compose pull && up -d`   |
| `@aurevia/web` | EC2, behind nginx at `<domain>`                                 | `deploy.yml` → GHCR image → `docker compose pull && up -d`   |
| `@aurevia/web` | GitHub Pages preview, `prakash116.github.io/Marketing-Platform` | `pages.yml` on push to `main` (static export, no API routes) |

`deploy.yml` is **manual only** (`workflow_dispatch`, input `target: api | web | both`).
It backs up Postgres to S3 before an api deploy and rolls back to the previous image
tag if the health check fails. Required secrets and variables are listed in
[`deploy/README.md`](deploy/README.md).

## Security

Reporting a vulnerability: [`SECURITY.md`](SECURITY.md). The security posture of each
app — CSP and nonces, cookie rules, CSRF, rate limits, serializer allow-lists, boot
guards — is documented in [`docs/security.md`](docs/security.md).

## Conventions

- **Commits** follow Conventional Commits; `commitlint` enforces it in a `commit-msg` hook.
- **Pre-commit** runs `lint-staged` (eslint + prettier on staged files) and `gitleaks protect --staged`.
- **Never commit secrets.** Only `*.env.example` files are tracked.
