# Deploying Aurevia

Production runs on a single EC2 instance with nginx terminating TLS in front of
the `web` and `api` containers. `deploy.yml` is **manual only**
(`workflow_dispatch`, input `target: api | web | both`): nothing reaches
production until someone runs it.

```
                         ┌── <domain>      → web:3000
internet ── nginx :443 ──┤
                         └── api.<domain>  → api:4000
                                 │
                   postgres:5432 ┴ redis:6379   (internal network only)
```

## What a deploy does

1. **Builds** multi-arch images (`linux/arm64` for t4g, `linux/amd64` for
   anything else) and pushes them to GHCR, tagged with the short commit SHA and
   `latest`.
2. **Backs up** Postgres with `pg_dump` to S3 before an `api` deploy, and
   refuses to continue if the dump is missing, truncated or not valid gzip.
   (`skip_backup: true` overrides this. Do not.)
3. **Migrates** with `prisma migrate deploy`, which only applies committed
   migrations and never resets.
4. **Restarts** only the selected services, then waits up to 5 minutes for the
   healthchecks baked into both images.
5. **Rolls back** to the previously deployed tags if any selected service fails
   to become healthy, then fails the run.
6. **Summarises** the deployed SHA, the outcome and who ran it.

The live tags are recorded in `deploy/.deploy.env` on the host. That file is how
a rollback knows where to go back to, so do not delete it.

## First-time host setup

```bash
sudo mkdir -p /opt/aurevia && cd /opt/aurevia
# Copy deploy/ and the compose file here (or clone the repo).
cp deploy/api.env.example deploy/api.env   # then fill in the real values
cp deploy/db.env.example  deploy/db.env
cp deploy/web.env.example deploy/web.env
chmod 600 deploy/*.env

# Point the two vhosts at the real domain.
sed -i 's/example.com/yourdomain.com/g' deploy/nginx/web.conf deploy/nginx/api.conf

# Issue certificates once (nginx must be up to serve the ACME challenge).
docker compose -f deploy/docker-compose.prod.yml up -d nginx
docker compose -f deploy/docker-compose.prod.yml run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com \
  --email ops@yourdomain.com --agree-tos --no-eff-email
docker compose -f deploy/docker-compose.prod.yml up -d
```

The `certbot` service then renews every 12 hours. Nginx needs a reload after a
renewal; the deploy workflow does one, or run it by hand:

```bash
docker compose -f deploy/docker-compose.prod.yml exec nginx nginx -s reload
```

### Sizing

The memory budget is web 512m + api 512m + postgres 512m + redis 192m + nginx
64m + certbot 64m ≈ **1.9 GB**, which does not fit comfortably on a 2 GB
`t4g.small`. Either run `web` and `api` on separate instances, or use a
`t4g.medium` (4 GB) before deploying both to one host.

## Repository secrets and variables

Referenced by name only; nothing here is ever committed.

### Secrets — `Settings → Secrets and variables → Actions → Secrets`

| Secret              | Used by     | What it is                                                                                |
| ------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `EC2_HOST`          | deploy      | Public hostname or IP of the instance                                                     |
| `EC2_USER`          | deploy      | SSH user (`ubuntu` on Ubuntu AMIs)                                                        |
| `EC2_SSH_KEY`       | deploy      | **Private** key, PEM, whose public half is in the user's `authorized_keys`                |
| `BACKUP_S3_BUCKET`  | deploy      | Bucket for `pg_dump` output. The instance role needs `s3:PutObject` on it                 |
| `SENTRY_AUTH_TOKEN` | build (web) | Uploads source maps. Scope: `project:releases`. Optional — omit and maps are not uploaded |

`GITHUB_TOKEN` is provided by Actions and needs no setup; it is what pushes to
GHCR.

### Variables — `Settings → Secrets and variables → Actions → Variables`

These are **public**: they are inlined into the browser bundle at build time.
Never put a secret here.

| Variable                    | Example                                      |
| --------------------------- | -------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`       | `https://yourdomain.com`                     |
| `NEXT_PUBLIC_API_URL`       | `https://api.yourdomain.com`                 |
| `NEXT_PUBLIC_MEDIA_CDN_URL` | `https://cdn.yourdomain.com`                 |
| `NEXT_PUBLIC_SENTRY_DSN`    | `https://…@o0.ingest.sentry.io/0` (optional) |
| `NEXT_PUBLIC_POSTHOG_KEY`   | `phc_…` (optional)                           |
| `NEXT_PUBLIC_POSTHOG_HOST`  | `https://eu.i.posthog.com` (optional)        |

Changing any `NEXT_PUBLIC_*` variable needs a **rebuild**, not a restart: the
value is compiled into the JavaScript.

### Host env files (never in git)

| File             | Holds                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| `deploy/api.env` | API runtime config and secrets — see `apps/api/.env.example`          |
| `deploy/db.env`  | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `REDIS_PASSWORD` |
| `deploy/web.env` | `API_INTERNAL_URL`, optional `AUTH_COOKIE_DOMAIN`                     |

In production the API refuses to start unless `TRUST_PROXY=1` (nginx is one
hop), `CORS_ORIGINS` lists explicit origins with no `*`, the JWT secrets are 32+
characters, `OTP_PROVIDER` is not `static`, and `SWAGGER_PASSWORD` is set if
Swagger is enabled. Those guards are deliberate; fix the config rather than
removing them.

## Repository settings the owner must click

A workflow cannot set these. All are under **Settings** in
`github.com/prakash116/Marketing-Platform`.

### 1. Branch protection — `Settings → Branches → Add branch ruleset`

Target `main`, then enable:

- **Require a pull request before merging** → 1 approval
- **Dismiss stale approvals when new commits are pushed**
- **Require review from Code Owners** (`.github/CODEOWNERS` is in place)
- **Require status checks to pass**, and add these as required:
  `Lint, typecheck, test, build`, `e2e (api)`, `e2e (web)`, `Security`
  (leave `Lighthouse (report)` out — it is intentionally non-blocking)
- **Require branches to be up to date before merging**
- **Require conversation resolution before merging**
- **Block force pushes** and **Restrict deletions**
- Do **not** tick "Allow administrators to bypass"

### 2. Secret scanning — `Settings → Code security`

- **Secret scanning**: Enable
- **Push protection**: Enable — this is the one that stops a key reaching the
  remote at all, rather than telling you afterwards
- **Dependabot alerts**: Enable
- **Dependabot security updates**: Enable
  (`.github/dependabot.yml` already schedules the weekly version updates)
- **Private vulnerability reporting**: Enable — `SECURITY.md` points reporters at it

### 3. Actions — `Settings → Actions → General`

- **Workflow permissions**: _Read repository contents and packages permissions_
  (each workflow asks for more where it needs it)
- Untick **Allow GitHub Actions to create and approve pull requests**

### 4. Environment — `Settings → Environments → New environment`

Create `production` (the deploy job references it) and add **Required
reviewers** so a deploy needs a second person to approve it.

### 5. Pages (only if the preview stays) — `Settings → Pages`

Source: **GitHub Actions**. `pages.yml` publishes the static export to
`prakash116.github.io/Marketing-Platform`. It is a preview with no server, no
API routes and a weaker CSP; see the Scope section of `SECURITY.md`.

## Rolling back by hand

The workflow rolls back automatically on a failed health check. To go back to an
older release deliberately:

```bash
cd /opt/aurevia
printf 'API_IMAGE_TAG=%s\nWEB_IMAGE_TAG=%s\n' <old-sha> <old-sha> > deploy/.deploy.env
export $(grep -v '^#' deploy/.deploy.env | xargs)
docker compose -f deploy/docker-compose.prod.yml pull web api
docker compose -f deploy/docker-compose.prod.yml up -d --no-deps web api
```

A rollback does **not** undo a database migration. If a release included a
destructive migration, restore the pre-deploy dump from
`s3://<BACKUP_S3_BUCKET>/postgres/` instead.
