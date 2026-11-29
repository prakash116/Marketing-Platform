# Security posture

How the two apps are hardened, and — more usefully — _why_ each choice was made
and what it costs. To report a vulnerability, see [`SECURITY.md`](../SECURITY.md).

## Content-Security-Policy: nonce-based, and what that forced

The web app sends a per-request CSP whose `script-src` carries a fresh nonce,
minted in [`apps/web/src/proxy.ts`](../apps/web/src/proxy.ts) (Next.js 16 renamed
`middleware.ts` to `proxy.ts`).

```
script-src 'self' 'nonce-<random>' 'strict-dynamic'
```

`'strict-dynamic'` means a browser **ignores** `'self'` and every host in the
allow-list for scripts: only a script carrying the nonce runs. That is the point
— an injected `<script>` cannot guess the nonce — but it has a consequence worth
understanding before anyone changes the rendering strategy.

### Why every page is dynamically rendered

Next.js applies the nonce **during server rendering**. A statically prerendered
page is generated at build time, when no request and therefore no nonce exists,
so its script tags ship without one — and `'strict-dynamic'` then blocks all of
them. The app would serve HTML and never hydrate.

So `apps/web/src/app/layout.tsx` sets `dynamic = "force-dynamic"`, and
`cacheComponents` (Partial Prerendering) and `partialPrefetching` are off in
`next.config.ts`. This was verified rather than assumed: against a production
build, all 22 script tags carry the nonce from the response header, and
`e2e/security-headers.spec.ts` asserts it on every CI run.

**The cost is real**: no static optimisation, no ISR, no CDN caching of
documents, and a server render per request. The repository previously chose the
opposite trade (a static CSP with `'unsafe-inline'`, documented in the old
`security-headers.ts`); this reverses that decision in favour of the stronger
policy.

**The alternative, if the cost becomes a problem**: hash-based CSP via
`experimental.sri` in `next.config.ts`. Next.js computes script hashes at build
time, so pages can stay static with no `'unsafe-inline'`. It is marked
experimental and App Router only. Switching means setting `experimental.sri`,
removing `force-dynamic`, re-enabling `cacheComponents`, and dropping the nonce
from `buildContentSecurityPolicy`.

### Why the CSP is not in `next.config.ts`

`headers()` cannot mint a per-request value. It carries only the
request-independent headers. The CSP is sent **only** from `proxy.ts`: when two
`Content-Security-Policy` headers are present a browser enforces _both_, so a
second static policy would intersect with the nonce policy and block the very
scripts the nonce exists to allow.

### Where `'unsafe-inline'` remains, and why that is acceptable

`style-src` keeps `'unsafe-inline'`. Tailwind and `next/font` emit inline
`<style>` blocks that Next.js does not nonce. A style cannot exfiltrate data the
way a script can, and `script-src` stays strict — which is where injection
actually becomes code execution.

One inline script is not Next.js's: `next-themes` sets the theme class before
paint to avoid a flash of the wrong theme. The nonce is read in the root layout
from the `x-nonce` request header and passed to `ThemeProvider`. Without it the
CSP blocks that script and every visitor sees a theme flash.

### Adding a third-party origin

Edit `apps/web/src/config/security-headers.ts`. A new script host also needs the
nonce (`<Script nonce={...}>`), because `'strict-dynamic'` ignores host
allow-lists for scripts.

## Auth: where the tokens live

| Token         | Stored                                                           | Reachable by JavaScript      |
| ------------- | ---------------------------------------------------------------- | ---------------------------- |
| Refresh token | `httpOnly` cookie, `Secure`, `SameSite=Strict`, `Path=/api/auth` | **No**                       |
| Access token  | In memory, in the client                                         | Yes, for its ~15 minute life |

Nothing is in `localStorage`. The consequence that matters: an XSS cannot steal
a long-lived credential, because the refresh token is unreadable to script and
`Path=/api/auth` means no other request even carries it.

The API itself is Bearer-only and sets no cookies. The cookie exists solely
between the browser and the Next.js route handlers in
`apps/web/src/app/api/auth/`, which proxy the API and strip `refreshToken` out of
the response body ([`split-refresh-token.ts`](../apps/web/src/lib/auth/split-refresh-token.ts),
with a test asserting the secret appears nowhere in what the browser receives).

### CSRF

`SameSite=Strict` already stops a cross-site request carrying the cookie, but
every cookie-bearing route checks as well, in
[`csrf.ts`](../apps/web/src/lib/auth/csrf.ts):

1. **`Sec-Fetch-Site` must be `same-origin`.** Set by the browser and
   unspoofable by page script — the strongest signal, but missing on older
   browsers.
2. **Origin + double-submit token**, as the fallback: the `x-csrf-token` header
   must equal the `aurevia_csrf` cookie, compared in constant time. An attacker
   on another origin can neither read our cookie nor set our header.

A rejection answers `403` with no detail. The reason is logged server-side only:
telling the caller which check fired tells them how to get past it.

## API

- **helmet** with CSP disabled (a JSON API renders no document, so a policy
  protects nothing) and HSTS on for a year including subdomains.
- **CORS** from `CORS_ORIGINS` only. A `*` is refused at boot, in every
  environment: with `credentials: true` a wildcard lets any page read
  authenticated responses.
- **Body limit** 1 MB. Media never passes through the API — the browser PUTs
  directly to S3 with a presigned URL.
- **Rate limits**: a global Redis throttler plus stricter per-route limits on
  `auth/otp/send`, `auth/otp/verify`, `auth/refresh`, `auth/roles` and
  `media/presign`. OTP additionally has its own per-phone and per-IP budget.
- **`TRUST_PROXY`** must equal the number of proxy hops (1 behind nginx) and is
  refused at `0` in production. At `0` Express ignores `X-Forwarded-For` and
  every per-IP limit sees only nginx's address — one client could exhaust the
  budget for everyone. Set too high, a client could spoof its own IP and evade
  the limits entirely.
- **Validation**: Zod on every route, unknown keys stripped, ids validated as
  `cuid`, page size capped at `MAX_PAGE_LIMIT` (50) so a caller cannot ask for
  10,000 rows.
- **Ownership**: enforced by putting the owner in the query
  ([`ownedWhere`](../apps/api/src/common/utils/ownership.ts)) rather than loading
  a row and comparing afterwards — a scoped query cannot be raced and cannot be
  half-applied inside a transaction. A row that is not yours answers **404, not
  403**: a 403 confirms the id exists.
- **Private fields**: `toPublic()` is an **allow-list**, not a deny-list. A
  deny-list silently passes through whatever column someone adds next; this
  refuses any key that is not explicitly public, at every depth including inside
  arrays. In non-production it throws, so a leak fails the test suite.
- **Logs**: pino redacts `authorization`, `cookie`, `set-cookie`,
  `x-csrf-token`, `password`, `otp`, `code`, `token`, `accessToken`,
  `refreshToken`, `pan`, `panEncrypted`, `upiId` and `dateOfBirth` at any depth.
  Request bodies are never serialised, and auth-route query strings are dropped.
- **Swagger** is behind HTTP basic auth with a constant-time credential
  comparison, and `SWAGGER_PASSWORD` is mandatory whenever Swagger is enabled
  outside local development.
- **Health**: `/health` returns uptime only. `/health/ready` returns
  `{ status }` to the public; the per-dependency detail (which component is
  down, its error text) needs `HEALTH_INTERNAL_TOKEN`, so the endpoint cannot be
  used to map the infrastructure.

### Boot guards

The API refuses to start in production when any of these hold. They exist
because each one is a mistake that is invisible until it is exploited:

| Condition                                           | Why it is fatal                                    |
| --------------------------------------------------- | -------------------------------------------------- |
| `OTP_PROVIDER=static`                               | Anyone who knows the fixed code logs in as anyone  |
| A JWT secret under 32 chars, or a known placeholder | Forgeable tokens                                   |
| `CORS_ORIGINS` contains `*`                         | Any site can read authenticated responses          |
| `SWAGGER_ENABLED` without `SWAGGER_PASSWORD`        | The whole API surface published                    |
| `TRUST_PROXY=0`                                     | Rate limits see the proxy, not the client          |
| `FIELD_ENCRYPTION_KEY` equal to the example key     | Encrypted columns readable by anyone with the repo |

## Repository

- **gitleaks** on every PR diff and in a `pre-commit` hook. GitHub secret
  scanning with **push protection** is the backstop that stops a key reaching
  the remote at all.
- **`pnpm audit --audit-level=high`** and **CodeQL** on every PR; Dependabot
  alerts plus weekly grouped updates.
- **CODEOWNERS** marks the security-sensitive paths (proxy, config, auth
  routes, env schemas, CI, deploy) so a change there is never reviewed casually.
- The PR template carries a security checklist covering auth, validation,
  secrets, output and logs.
- Only `*.env.example` files are committed; `.env*` is ignored repo-wide.

The repository settings that cannot be set from code — branch protection,
required checks, push protection, the `production` environment — are listed with
exact click paths in [`deploy/README.md`](../deploy/README.md).

## Known gaps

Honest list, so nobody mistakes these for solved:

- **The GitHub Pages preview** is a static export with no server, so it has no
  nonce and ships `'unsafe-inline'` in `script-src`, and it has no `/api/auth`
  routes. It holds no data. It is out of scope in `SECURITY.md`.
- **Next.js 16.4.3 reports a known advisory** via its own build-time notice. The
  fix is a version bump; see the TODO in the migration summary.
- **i18n copy extraction is incomplete** — 65 user-facing strings are still
  inline in JSX. `pnpm --filter @aurevia/web check:copy` reports them and runs
  non-blocking in CI.
- **Coverage thresholds sit at the measured floor** (~38% lines), not the 60%
  the brief wants. They are a ratchet against regression, not a target.
- **No Subresource Integrity** on the first-party bundle (see the CSP
  alternative above) and no `Report-To` / CSP violation reporting endpoint yet.
