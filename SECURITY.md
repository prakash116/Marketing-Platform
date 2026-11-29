# Security Policy

## Reporting a vulnerability

**Please do not open a public issue, pull request or discussion for a security
problem.** A public report tells everyone, including whoever would exploit it,
before there is a fix.

Report it privately, either way:

1. **GitHub private advisory** (preferred) —
   [open a draft advisory](https://github.com/prakash116/Marketing-Platform/security/advisories/new).
   It is visible only to the maintainers and gives us a private place to work
   with you on a fix and a CVE if one is warranted.
2. **Email** — `security@aurevia.in`. If you want to encrypt it, ask for a key
   in a first, contentless mail.

### What to include

The more of this you can give us, the faster the fix:

- what the issue is, and what an attacker gets out of it
- the exact steps, request or payload that triggers it
- the affected URL, endpoint or file, and the commit or deployed version
- anything about your setup that mattered (browser, account role, region)

A proof of concept is welcome. Please keep it to the smallest thing that
demonstrates the issue.

### What happens next

| When                   | What                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| Within 3 working days  | We acknowledge the report and say whether we can reproduce it                             |
| Within 10 working days | We send an assessment: severity, whether we treat it as in scope, and a target fix date   |
| On release             | We confirm the fix, and credit you in the advisory unless you would rather stay anonymous |

We will keep you updated while it is open, and we will tell you before any
public disclosure.

## Scope

In scope: this repository, the web app, the API, the container images and the
deployment configuration here.

Out of scope, and already known:

- findings that only apply to the GitHub Pages **preview** build
  (`prakash116.github.io/Marketing-Platform`). It is a static export with no
  server, so it ships a weaker `unsafe-inline` CSP and has no API routes. It
  holds no data and is not the product.
- missing headers on responses that are not documents (the API returns JSON and
  deliberately sends no CSP)
- reports produced only by an automated scanner, with no demonstrated impact
- denial of service by volume, social engineering, and anything requiring
  physical access to a user's device

## Safe harbour

We will not pursue or support legal action against research that respects this
policy: report promptly, do not access, modify or keep other people's data, do
not degrade the service for others, and give us a reasonable chance to fix the
issue before telling anyone else. If you are unsure whether something is
allowed, ask first.

## Supported versions

This is a deployed application, not a distributed library: only the currently
deployed revision of `main` is supported, and fixes ship forward rather than as
patches to older tags.

## How this project tries to stay safe

So you know what is already covered, and what a finding would be:

- **Dependencies** — Dependabot alerts and weekly grouped update PRs;
  `pnpm audit --audit-level=high` and a CodeQL scan run in CI on every PR.
- **Secrets** — gitleaks runs on every PR diff and in a `pre-commit` hook, and
  GitHub secret scanning with push protection is enabled on the repository. Only
  `*.env.example` files are committed.
- **Web** — a nonce-based Content-Security-Policy minted per request, HSTS,
  `frame-ancestors 'none'`, and a `Permissions-Policy` that turns off camera,
  microphone and geolocation. See [`docs/security.md`](docs/security.md).
- **Auth** — the refresh token lives only in an `httpOnly`, `Secure`,
  `SameSite=Strict` cookie; the access token is held in memory and never in
  `localStorage`. State-changing cookie routes reject cross-site requests.
- **API** — Zod validation on every route with unknown fields stripped, Redis
  rate limits globally and per route, an allow-list serializer so private
  columns cannot leak on public routes, and boot guards that refuse to start a
  production process with a wildcard CORS origin, a weak JWT secret, a static
  OTP provider or unauthenticated Swagger.
