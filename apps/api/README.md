# Aurevia API (`apps/api`)

This is the NestJS 11 backend for the Aurevia creator marketplace. On top of the foundation (config, logging,
errors, Prisma, Redis, BullMQ, S3, mail, Socket.IO, scheduler, health) it currently has these modules:
**Auth** (phone OTP, multi-role), **Creators** (profile, onboarding, verification), **Media** (uploads +
WebP processing), **Public** (creator profiles, lookups), **Admin** (creator review), **Business** (minimal
business profile), **Jobs** (post/apply/hire/deliver/review, with an auto-approve scheduler), **Chat** (real-time
messaging with contact-detail masking), **Payments** (UPI-link + UTR submission, admin verification, payouts,
invoices) and **Notifications** (in-app + email). See
[docs/creator-dashboard-audit.md](../../docs/creator-dashboard-audit.md) for what's built vs. still a TODO.

## Run locally

Prerequisites: Node 24.9+, pnpm 11 (`corepack enable` or `npm i -g pnpm@11`), Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # defaults match docker-compose.yml
docker compose up -d                     # postgres, redis, minio (+ bucket), mailpit
pnpm db:migrate                          # apply migrations
pnpm db:seed                             # lookup tables + settings + admin (idempotent)
pnpm db:seed:dev                         # optional: 20 sample creators (local only)
pnpm db:seed:portfolios                  # optional: 5 full + 1 sparse creator portfolios (needs db:seed:dev)
pnpm --filter api dev                    # http://localhost:4000/api/v1 (watch mode)
```

### Logging in locally (no SMS)

`.env.example` uses `OTP_PROVIDER=static`, so no SMS is sent and no MSG91 account is needed:

| Phone           | OTP      | Notes                                                                                                                |
| --------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `+919999999991` | `123456` | new user → choose a role (`POST /auth/roles`)                                                                        |
| `+919999999992` | `123456` | second test user                                                                                                     |
| `+919999999993` | `123456` | **ADMIN** after `pnpm db:seed` (`SEED_ADMIN_PHONE`)                                                                  |
| `+919900000001` | `123456` | **BUSINESS** "Spice Route Kitchen" after `pnpm db:seed:dev`                                                          |
| `+919900000002` | `123456` | **BUSINESS** "Glow Beauty Studio" after `pnpm db:seed:dev`                                                           |
| `+918000000001` | `123456` | **CREATOR** "Aarav Mehta" (hero account with an active contract, chat and earnings history) after `pnpm db:seed:dev` |

`pnpm db:seed:dev` also prints this exact table (with current role notes) after it runs, and seeds 9 contracts —
one at every resting `ContractStatus` — plus jobs, applications, invites, conversations, payments, payouts,
invoices and notifications to match.

`pnpm db:seed:portfolios` (after `db:seed:dev`) upgrades 5 of those creators to complete public portfolios
(work items with processed thumbnails, experience, training, reviews, connections) — e.g. `/c/vikram.laughs` —
plus one sparse profile (`/c/meera.styles`).

For Playwright/CI only, `OTP_DISABLE_RATE_LIMITS=true` skips the OTP resend cooldown and hourly caps (the app
refuses it in production, and the API test env forces it off so the throttler suites stay meaningful).

Any other number gets `OTP_PROVIDER_NOT_CONFIGURED`. The app **refuses to start** with
`OTP_PROVIDER=static` in production. Switching to real SMS means setting `OTP_PROVIDER=msg91` plus
`MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID`.

```bash
curl -X POST localhost:4000/api/v1/auth/otp/send   -H 'content-type: application/json' -d '{"phone":"+919999999991"}'
curl -X POST localhost:4000/api/v1/auth/otp/verify -H 'content-type: application/json' -d '{"phone":"+919999999991","code":"123456"}'
# → { accessToken, refreshToken, user, isNewUser }. Send "Authorization: Bearer <accessToken>".
```

### API overview (details in Swagger)

| Area          | Endpoints                                                                                                                                                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth          | `POST /auth/otp/send`, `/otp/verify`, `/refresh`, `/logout`, `/roles`, `/active-role`, `GET /auth/me`                                                                                                                                                                                         |
| Creators      | `GET/PATCH /creators/me`, `username-available`, `me/username`, `me/onboarding-step`, `me/platforms`, `me/types`, `me/categories`, `me/rates`, `me/samples`, `me/payout`, `me/verification`, `GET /creators/me/dashboard` (role CREATOR)                                                       |
| Portfolio     | `GET/PUT /creators/me/portfolio` (settings + section order), `GET …/portfolio/score`, `PATCH …/portfolio-profile`, CRUD + `POST …/reorder` on `me/experience`, `me/training` and `me/work-items`, `GET …/work-items/importable` (import from completed contracts) — all role CREATOR          |
| Media         | `POST /media/presign` → PUT the file to `uploadUrl` → `POST /media/:id/complete` → poll `GET /media/:id`                                                                                                                                                                                      |
| Public        | `GET /public/creators/:username`, `GET /lookups` (no auth)                                                                                                                                                                                                                                    |
| Business      | `GET/PUT /business/me` (role BUSINESS)                                                                                                                                                                                                                                                        |
| Jobs          | `GET /jobs`, `GET /jobs/:id`, `POST /jobs/:id/apply`, `POST /applications/:id/withdraw`, `GET /creators/me/applications`, `/invites`, `/contracts`, `POST /invites/:id/accept`, `/decline`, `GET /contracts/:id` (CREATOR or BUSINESS), `POST /contracts/:id/deliveries` (CREATOR)            |
| Business jobs | `POST /business/jobs`, `GET /business/jobs`, `POST …/:id/close`, `GET …/:id/applicants`, `POST …/:id/applicants/:applicationId`, `POST …/:id/invites`, `GET …/:id/contracts`, `POST /business/contracts/:id/review` (role BUSINESS)                                                           |
| Chat          | `GET /conversations`, `GET/POST /conversations/:id/messages`, `POST /conversations/:id/read` — plus Socket.IO events on the same `/realtime` namespace                                                                                                                                        |
| Payments      | `GET/POST /business/contracts/:id/payment` (BUSINESS); `GET /admin/payments`, `POST …/:id/verify`, `/reject`, `GET /admin/payouts-due`, `POST /admin/contracts/:id/payout` (ADMIN); `GET /creators/me/earnings/summary`, `/ledger`, `/creators/me/payouts`, `GET /payouts/:id/slip` (CREATOR) |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `/read-all`, `GET/PUT /me/notification-preferences`                                                                                                                                                  |
| Admin         | `GET /admin/creators`, `GET /admin/creators/:id`, `PATCH …/:id/verification`, `PATCH …/:id/status` (ADMIN)                                                                                                                                                                                    |

Auth rules: the access token is a 15-minute JWT (`sub`, `roles`, `activeRole`, `sid`). The refresh token rotates
on every use, and reusing an old one revokes every session. CREATOR and BUSINESS routes need that role to be the
**active** role, while ADMIN only needs to be among the user's roles.

**Media bucket layout.** `uploads/…` holds the originals (private, may contain EXIF). `creators/…` holds the
processed WebP images (public via `MEDIA_CDN_URL`). `private/…` holds verification screenshots, which only admins
can see, through 5-minute signed URLs. In production, CloudFront must expose **only** the `creators/` prefix.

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
- **Secrets**: `FIELD_ENCRYPTION_KEY` encrypts PANs. Generate a fresh one (the app refuses the example key in
  production) and **back it up**, because losing it makes stored PANs unreadable. `OTP_PROVIDER` must be `msg91`.
- **CloudFront**: serve only the `creators/` prefix of the media bucket (originals and verification images stay
  private). The media worker runs inside the API process (BullMQ, sharp, 1 libvips thread).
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
