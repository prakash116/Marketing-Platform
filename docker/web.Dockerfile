# syntax=docker/dockerfile:1.7
# Multi-arch web image (linux/arm64 for AWS t4g, linux/amd64 for laptops/CI).
#   docker buildx build --platform linux/arm64,linux/amd64 -f docker/web.Dockerfile -t aurevia-web .
# Build context: repository root.

ARG NODE_IMAGE=node:22-alpine
ARG PNPM_VERSION=11.14.0

# ---------- base: node + pnpm ----------
FROM ${NODE_IMAGE} AS base
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    NEXT_TELEMETRY_DISABLED=1
RUN apk add --no-cache libc6-compat \
 && npm install -g pnpm@${PNPM_VERSION} \
 && pnpm --version
WORKDIR /repo

# ---------- deps: install from manifests only, so the layer caches ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/tsconfig/package.json packages/tsconfig/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
 && pnpm install --frozen-lockfile --filter "@aurevia/web..."

# ---------- build: shared first, then the Next.js standalone output ----------
FROM deps AS build
COPY turbo.json ./
COPY packages ./packages
COPY apps/web ./apps/web

# NEXT_PUBLIC_* values are inlined into the client bundle at build time, so they
# are build args, not runtime env. Rebuild the image to change them.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_APP_ENV=production
ARG NEXT_PUBLIC_MEDIA_CDN_URL
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV} \
    NEXT_PUBLIC_MEDIA_CDN_URL=${NEXT_PUBLIC_MEDIA_CDN_URL} \
    NEXT_PUBLIC_SENTRY_DSN=${NEXT_PUBLIC_SENTRY_DSN} \
    NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY} \
    NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST}

RUN pnpm --filter "@aurevia/shared" build \
 && pnpm --filter "@aurevia/web" build

# ---------- runtime: only the standalone bundle ----------
# `output: "standalone"` already traced the exact node_modules files needed, so
# nothing is installed here. In a workspace the bundle nests under apps/web.
FROM ${NODE_IMAGE} AS runtime
# tini only. The healthcheck uses node's own fetch rather than wget or curl, so
# the runtime ships no HTTP client for an attacker to reuse.
#
# npm, npx, yarn and corepack are removed because `output: "standalone"` runs
# under plain `node` and nothing here installs packages — a package manager in a
# production image is a way to fetch and run code at runtime.
#
# This is a hardening measure, not a size one: the files still exist in the base
# layer, so `docker images` only drops ~5 MB. See the size note at the bottom.
RUN apk add --no-cache tini \
 && rm -rf \
      /usr/local/lib/node_modules/npm \
      /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx \
      /usr/local/bin/corepack \
      /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg \
 && rm -rf /root/.npm /usr/local/share/.cache
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS="--enable-source-maps"
WORKDIR /app

# node:alpine already ships an unprivileged `node` user (uid 1000).
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone/ ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public

USER node
EXPOSE 3000
# "/" is server-rendered, so a 200 here means Node, the router and the proxy all
# work. Uses node's built-in fetch: no wget or curl in the image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "apps/web/server.js"]

# ---------- image size ----------
# Measured 320 MB (linux/amd64). The brief asked for ~<250 MB, which cannot be
# met while the base is node:22-alpine: that image is 239 MB on its own, and the
# app adds only ~64 MB on top (56 MB standalone bundle, 2 MB static, 2 MB
# public, 3 MB tini).
#
# To actually get under 250 MB the base has to change, which is a deliberate
# decision rather than a tweak:
#   * gcr.io/distroless/nodejs22 (~110 MB) — smallest, but no shell, so
#     `docker exec` debugging and shell-form healthchecks stop working.
#   * alpine:3.21 plus the node binary copied in (~90 MB) — small and keeps a
#     shell, but the Node runtime is then ours to patch, not the base image's.
