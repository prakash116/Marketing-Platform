# syntax=docker/dockerfile:1.7
# Multi-arch API image (linux/arm64 for AWS t4g, linux/amd64 for laptops/CI).
#   docker buildx build --platform linux/arm64,linux/amd64 -f docker/api.Dockerfile -t aurevia-api .
# Build context: repository root.

ARG NODE_IMAGE=node:22-alpine
ARG PNPM_VERSION=11.14.0

# ---------- base: node + pnpm ----------
FROM ${NODE_IMAGE} AS base
ARG PNPM_VERSION
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true
# openssl: Prisma engines need it on Alpine (musl).
RUN apk add --no-cache openssl libc6-compat \
 && npm install -g pnpm@${PNPM_VERSION} \
 && pnpm --version
WORKDIR /repo

# ---------- deps: install with only manifests (cached until a manifest changes) ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/tsconfig/package.json packages/tsconfig/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
 && pnpm install --frozen-lockfile --filter "@aurevia/api..."

# ---------- build: compile shared + api, then produce a slim prod bundle ----------
FROM deps AS build
COPY turbo.json ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm --filter "@aurevia/shared" build \
 && pnpm --filter "@aurevia/api" build
# `pnpm deploy` copies the api with only production deps and the built shared package.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter "@aurevia/api" deploy --prod --legacy /out \
 && cd /out \
 && test -f dist/main.js \
 && ./node_modules/.bin/prisma generate \
 && rm -rf node_modules/.cache

# ---------- runtime ----------
FROM ${NODE_IMAGE} AS runtime
RUN apk add --no-cache openssl libc6-compat tini wget
ENV NODE_ENV=production \
    PORT=4000 \
    NODE_OPTIONS="--enable-source-maps"
WORKDIR /app

COPY --from=build --chown=node:node /out ./
COPY --chown=node:node docker/api-entrypoint.sh /usr/local/bin/api-entrypoint.sh
RUN chmod +x /usr/local/bin/api-entrypoint.sh

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/v1/health" >/dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--", "/usr/local/bin/api-entrypoint.sh"]
CMD ["node", "dist/main.js"]
