# Aurevia API (`apps/api`)

This is the NestJS 11 backend for the Aurevia creator marketplace. It is currently a **foundation only**:
config, logging, errors, Prisma, Redis, BullMQ, S3, mail, Socket.IO, the scheduler and health checks.
Business modules (auth, users, creators, jobs, chat, payments) are built on top of it, one at a time.

## Run locally

Prerequisites: Node 22+, pnpm 11 (`corepack enable` or `npm i -g pnpm@11`), Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # defaults match docker-compose.yml
docker compose up -d                     # postgres, redis, minio (+ bucket), mailpit
pnpm db:migrate                          # apply migrations
pnpm db:seed                             # lookup tables + settings (idempotent)
pnpm --filter api dev                    # http://localhost:4000/api/v1 (watch mode)
```

| What                    | URL                                                                  |
| ----------------------- | -------------------------------------------------------------------- |
| API                     | http://localhost:4000/api/v1                                         |
| Liveness / readiness    | `/api/v1/health`, `/api/v1/health/ready` (DB + Redis + S3)           |
| Swagger UI / JSON       | http://localhost:4000/docs, `/docs/json`                             |
| Socket.IO               | namespace `/realtime` on `http://localhost:4000` (path `/socket.io`) |
| MinIO console           | http://localhost:9001 (`minio` / `minio12345`)                       |
| Mailpit (caught emails) | http://localhost:8025                                                |
| Prisma Studio           | `pnpm db:studio` → http://localhost:5555                             |

### Checks

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e && pnpm build
```

`pnpm test:e2e` needs `docker compose up -d`. It uses the `aurevia_test` database and Redis db `1`,
and resets both before each run. See [prisma/README.md](prisma/README.md).

## Conventions

- **Responses**: `{ success: true, data, meta? }`, or `{ success: false, error: { code, message, details?, requestId } }`.
  Controllers just return data. Return `paginatePage(...)` / `paginateCursor(...)` to fill in `meta`.
- **Errors**: throw Nest HTTP exceptions or `AppException(status, code, message, details)`. Prisma
  `P2002` becomes 409 and `P2025` becomes 404. Zod errors become 422 with `details: [{ path, message, code }]`.
- **Auth**: every route needs a Bearer JWT unless it's marked `@Public()`. Use `@Roles(UserRole.ADMIN)` for
  role checks and `@CurrentUser()` / `@CurrentUser('id')` to read the user.
- **Validation**: `@Body(new ZodValidationPipe(schema))`, with the schema exported from `@aurevia/shared`.
- **Money** is integer paise (`formatINR` lives in `@aurevia/shared`). **Time** is stored in UTC and displayed
  with `formatIST`.
- **Logging**: use `new Logger(MyService.name)`. Every line carries `requestId`, and request bodies are never logged.
- **Config**: add each new env var to `src/config/env.schema.ts` **and** `.env.example`. The app refuses to boot
  if a variable is missing or invalid.

## Adding a feature module

```
src/modules/creators/
  creators.module.ts
  creators.controller.ts      # thin: parse input, call service, return data
  creators.service.ts         # business logic, Prisma access
  creators.service.spec.ts    # unit tests (mock PrismaService)
test/creators.e2e-spec.ts     # HTTP-level tests via createTestApp()
packages/shared/src/creators.ts  # Zod schemas + inferred types (DTOs), exported from index.ts
```

1. Add the models to `prisma/schema.prisma` (snake_case `@@map`, `cuid()` ids, timestamps, FK indexes), then run
   `pnpm db:migrate` and give the migration a name like `add_creators`.
2. Define the request/response schemas in `packages/shared` so the web app can use the same ones.
3. Create the module and register it under "feature modules" in `src/app.module.ts`.
4. For queues, add the name to `src/infra/queue/queue.constants.ts`, then use `BullModule.registerQueue` and a
   `WorkerHost` processor inside the feature module. Copy `health.processor.ts` as a starting point.
5. Write unit and e2e tests. Mount test-only controllers with `createTestApp({ controllers: [...] })`.

## Production notes

- **Host**: a single EC2 **t4g.small** (ARM64, 2 GB, Ubuntu 24.04) running
  [`deploy/docker-compose.prod.yml`](../../deploy/docker-compose.prod.yml): nginx (TLS, WebSockets), the api,
  postgres 16 tuned for low RAM, redis (AOF, `noeviction`) and certbot. Memory limits: api 512m, postgres 512m,
  redis 192m, nginx 64m. Postgres and Redis expose no ports.
- **Image**: `docker/api.Dockerfile` is multi-stage, uses `pnpm deploy`, runs as the non-root `node` user and is built for
  `linux/arm64` and `linux/amd64`. The entrypoint runs `prisma migrate deploy` and then starts the app (set `SKIP_MIGRATIONS=true` to skip that).
- **Media**: S3 bucket `S3_BUCKET_MEDIA`, served through CloudFront (`MEDIA_CDN_URL`). In prod, leave `S3_ENDPOINT`
  and the access keys empty: the SDK uses the **EC2 instance role**, which needs
  `s3:PutObject/GetObject/ListBucket` on the bucket and `ses:SendEmail`. Clients upload directly with a presigned PUT
  (jpeg/png/webp, at most 5 MB, size is signed).
- **Mail**: SES v2 (`MAIL_TRANSPORT=ses`, the default in production). Verify the sender domain in SES first.
- **Server setup (first time)**:
  1. Install Docker, then `git clone` the repo to `/opt/aurevia`.
  2. Create `deploy/api.env` and `deploy/db.env` from their `*.env.example` files (`chmod 600`).
  3. Replace `api.example.com` in `deploy/nginx/api.conf` and `OWNER` in the compose image name.
  4. Get the first certificate. Temporarily serve only the port-80 block, then run
     `docker compose -f deploy/docker-compose.prod.yml run --rm certbot certonly --webroot -w /var/www/certbot -d api.example.com`.
  5. `docker compose -f deploy/docker-compose.prod.yml up -d`
- **Deploys**: the GitHub Action `api-deploy` (manual) builds the multi-arch image, pushes it to GHCR, then SSHes in
  and runs `pull api && up -d`. Secrets: `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`. The server must be able to pull from GHCR
  (run `docker login ghcr.io` once with a read-only token).
- **Scaling later**: move to RDS + ElastiCache when one box is no longer enough. The Socket.IO Redis adapter and
  BullMQ already support several API instances. Cron jobs then need to move to BullMQ repeatable jobs.
