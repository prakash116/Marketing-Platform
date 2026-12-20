# syntax=docker/dockerfile:1.7
# End-to-end test runner: Node 24 (the repo's engines range; the Playwright image ships a
# newer Node that engine-strict refuses), pnpm, Chromium, and the whole workspace built.
#   docker compose -f docker-compose.e2e.yml --profile e2e run --rm e2e
# Build context: repository root.

ARG NODE_IMAGE=node:24-bookworm
ARG PNPM_VERSION=11.14.0

FROM ${NODE_IMAGE} AS runner
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    NEXT_TELEMETRY_DISABLED=1 \
    TURBO_TELEMETRY_DISABLED=1 \
    DO_NOT_TRACK=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN npm install -g pnpm@${PNPM_VERSION} && pnpm --version
WORKDIR /repo

# ---------- deps: manifests only, so the install layer caches ----------
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc turbo.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/tsconfig/package.json packages/tsconfig/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
 && pnpm install --frozen-lockfile

# Chromium + its system libraries, pinned to the @playwright/test version in the lockfile.
RUN pnpm --filter @aurevia/web exec playwright install --with-deps chromium

# ---------- build: shared, api (dist/main.js for config.e2e-spec), web standalone ----------
COPY packages ./packages
COPY apps ./apps

# NEXT_PUBLIC_* are inlined into the web bundle at build time. Inside the compose network
# the browser reaches the api by service name. The media host must match the api
# container's MEDIA_CDN_URL (it is allow-listed in the CSP img-src), so it stays the
# host-published address even though the runner's browser cannot load images from it.
ARG NEXT_PUBLIC_APP_URL=http://localhost:3000
ARG NEXT_PUBLIC_API_URL=http://api:4000
ARG NEXT_PUBLIC_APP_ENV=development
ARG NEXT_PUBLIC_MEDIA_CDN_URL=http://localhost:9000/aurevia-media-dev
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV} \
    NEXT_PUBLIC_MEDIA_CDN_URL=${NEXT_PUBLIC_MEDIA_CDN_URL}

RUN pnpm --filter "@aurevia/shared" build \
 && pnpm --filter "@aurevia/api" build \
 && pnpm --filter "@aurevia/web" build

COPY docker/e2e-run.sh /usr/local/bin/e2e-run.sh
RUN chmod +x /usr/local/bin/e2e-run.sh

VOLUME ["/results"]
CMD ["e2e-run.sh"]
