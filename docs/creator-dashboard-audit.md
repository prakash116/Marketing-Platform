# Creator Dashboard — Audit (Step 0)

Written before any new code for `feat/creator-dashboard`. Status values: **done**, **partial**, **missing**, **broken**.

## A. Auth + entry

| Feature                                                                  | Status      | Where                                                                  | Notes                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------ | ----------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/otp/send`                                                    | done        | `apps/api/src/modules/auth/auth.controller.ts`                         |                                                                                                                                                                                                                                    |
| `POST /auth/otp/verify`                                                  | done        | same                                                                   |                                                                                                                                                                                                                                    |
| `POST /auth/refresh` (rotation + reuse detection)                        | done        | `token.service.ts`                                                     | Reuse revokes all sessions, audit-logged.                                                                                                                                                                                          |
| `POST /auth/logout`                                                      | done        | `auth.controller.ts`                                                   |                                                                                                                                                                                                                                    |
| `GET /auth/me`                                                           | done        | same                                                                   |                                                                                                                                                                                                                                    |
| `POST /auth/roles`, `POST /auth/active-role`                             | done        | same                                                                   |                                                                                                                                                                                                                                    |
| Rate limits (1/30s, 5/hr/phone, 20/hr/IP, 5-wrong→15min block)           | done        | `otp/otp.service.ts`                                                   | Two independent layers: `@Throttle` on the route + Redis counters in the service.                                                                                                                                                  |
| `users` table, `roles[]`, `activeRole`                                   | done        | `prisma/schema.prisma` `User`                                          |                                                                                                                                                                                                                                    |
| Frontend: phone input                                                    | done        | `components/auth/phone-step.tsx`                                       |                                                                                                                                                                                                                                    |
| Frontend: 6-box OTP (paste/auto-advance/`one-time-code`)                 | done        | `components/auth/otp-input.tsx`                                        |                                                                                                                                                                                                                                    |
| Frontend: role cards (Creator/Business) → redirect                       | **broken**  | `components/auth/details-step.tsx`                                     | Role picker is a 3-way (Business/Agency/Creator) **combined with a full details form** on one screen, not the spec's lightweight card-then-redirect. Redirect always goes to generic `/dashboard`, never to `/creator/onboarding`. |
| Frontend ↔ real API wiring                                               | **broken**  | `components/auth/code-step.tsx`, `phone-step.tsx` call `mocks/auth.ts` | The real proxy routes (`app/api/auth/*`) exist and work (verified against containers in the prior session) but the UI never calls them — it's wired to a mock.                                                                     |
| Middleware protecting `/creator/**`, `/business/**`, `/admin/**` by role | **missing** | `src/proxy.ts`                                                         | Only sets the CSP nonce. No auth/role check at all.                                                                                                                                                                                |

**Plan:** rewire the auth UI to the real `/api/auth/*` routes, replace the combined signup form with the spec's 2-card picker for new users, add role-based route protection (see Part 3 design note below), redirect new creators to `/creator/onboarding`.

## B. Onboarding wizard `/creator/onboarding`

**Status: missing entirely.** No route, no step components, no resume-at-step store. The signup form's "creator" branch collects name/instagram/niches/followers/city only — a small subset of step 1, nothing for platforms/types/rate card/samples/payout.

Backend support for each step already exists (see section E) — this is purely a frontend build.

## C. Dashboard shell

**Status: missing.** `(app)/layout.tsx` + `AppHeader` exist but are business-shaped (wallet, team, billing nav). No `/creator` route group, no sidebar, no bottom nav. `stores/ui-store.ts` already has `sidebarCollapsed`/`mobileNavOpen` state ready to consume.

**Plan:** new route group `app/creator/`, new layout reusing `AppHeader` shell pattern with a creator nav config, new `Sidebar`/`BottomNav` components.

## D. Home `/creator`

**Status: missing**, but **backend is unusually far along**: `GET /creators/me/dashboard` already returns completion%, missingItems, verification status/reason, portfolio URL — with explicit placeholders (`profileViews: 0`, `jobsForYou: []`, `earnings: { totalPaise: 0, pendingPaise: 0 }`) marked "placeholders until Jobs/Earnings/Analytics modules exist." This is a clean extension point, not a rebuild.

## E. Profile + Verification + Settings

| Feature                                                 | Status                     | Where                                                                      |
| ------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------- |
| `GET/PATCH /creators/me`                                | done                       | `creators.controller.ts`                                                   |
| Username check/change (cooldown)                        | done                       | same                                                                       |
| Platforms CRUD + `totalFollowers` recompute             | done                       | `creators.service.ts` `refresh()`                                          |
| `PUT` types/categories/rates                            | done                       | same                                                                       |
| Samples CRUD + order (max 12)                           | done                       | same                                                                       |
| `GET/PUT /creators/me/payout` (PAN AES-256-GCM, masked) | done                       | `field-encryption.service.ts`, `creator.serializer.ts`                     |
| Verification submit/status                              | done                       | `creators.service.ts`                                                      |
| `GET/PUT /me/notification-preferences`                  | **missing**                | no route, no model                                                         |
| Completion % formula (20/20/15/15/15/10/5)              | done, matches spec exactly | `completion.ts`                                                            |
| ACTIVE-publish gate (basic+platform+rate)               | done                       | `isPublishable()`                                                          |
| Frontend profile/settings/verification pages            | **missing**                | no `/creator/profile`, `/creator/settings`, `/creator/verification` routes |

**Plan:** add `NotificationPreference` model + endpoint; build the three frontend pages reusing onboarding step components.

## F. Jobs

**Status: missing entirely.** No `Job`/`JobApplication`/`JobInvite`/`Contract`/`Delivery` models, no module, no frontend. Full build per spec.

## G. Messages (real-time chat)

**Status: missing entirely at the data/feature level.** `Conversation`/`Message` models don't exist. `RealtimeGateway` is a real, working Socket.IO `/realtime` namespace with a Redis adapter already wired for multi-instance fan-out — but `handleConnection` has a literal `// TODO(auth)` and does **no** JWT verification and **no** room joins; the only event is `ping`/`pong`. This is solid infrastructure to build chat on, not a stub to throw away.

**Plan:** add JWT handshake auth + `user:<id>`/`conversation:<id>` rooms to the existing gateway, add Conversation/Message models + module, build the chat UI with `socket.io-client` (new dependency, pre-approved).

## H. Earnings + Notifications

**Status: missing entirely.** No `Payment`/`Payout`/`Invoice`/`Notification`/`ProfileView` models. `CreatorPayoutDetails` (bank/PAN details) already exists but is a different thing from a `Payout` _transaction_ ledger. `MailService` works (SMTP dev / SES prod) but has zero callers and an explicit TODO to route through a queue rather than send inline — exactly the shape the spec's `NotificationsService.notify()` needs. `queue.constants.ts` already **reserves** the names `NOTIFICATIONS` and `SCHEDULED` for this, unregistered.

**Plan:** full build — models, `NotificationsService`, BullMQ `notifications` queue/processor (copy `HealthProcessor` shape), email templates, frontend bell + page, earnings page, PDF payout slip (simplified: HTML→PDF via a lightweight renderer, not a full Puppeteer pipeline — documented as a deliberate scope cut, see PR).

## I. Minimal business + admin side

**Status: missing.** `BusinessProfile` is a one-field stub (`businessName` only). No business or admin-for-jobs/payments module/routes exist anywhere.

**Plan:** minimal but real — job posting, applicant review/hire, payment UTR submission, delivery review, and admin payment verification + payout marking. No polish beyond function, as the brief specifies.

## J. Public profile `/c/[username]`

**Status: backend done, frontend missing.** `PublicCreatorsController`/`Service` + `creator.serializer.ts#toPublic()` already implement an allow-list serializer (rate card always included, verified badge, no phone/email/payout/DOB), Redis-cached 10 min, invalidated on profile update and on media-ready. No `ProfileView` tracking (section H) and no frontend route exist.

## Common infrastructure (reusable, no gaps)

- Response envelope / `ErrorCode` / pagination conventions — `packages/shared/src/api.ts`. New codes will be added per feature, following the existing section-comment convention.
- `ownedWhere()` / `assertOwned()` / `assertOwnedCount()` — `apps/api/src/common/utils/ownership.ts` — reused verbatim for every new owned resource (applications, contracts, messages, etc.).
- `toPublic()` allow-list serializer — `apps/api/src/common/serializers/public-fields.ts` — extend `PRIVATE_FIELDS` if a new sensitive field ever needs it (unlikely for this build).
- Queue pattern — copy `health.processor.ts` / `health-queue.service.ts` shape; `QUEUES.NOTIFICATIONS`, `QUEUES.SCHEDULED` already reserved.
- Mail — `MailService.send({ to, subject, html, text?, replyTo? })`, no templating system exists yet (plain template-literal HTML).
- Realtime — `RealtimeGateway` namespace `/realtime`, Redis-adapter-backed; needs auth + rooms added, not replaced.
- Scheduled jobs — `scheduler/sample.jobs.ts` has a literal commented stub for auto-approve-after-5-days; API README's own scaling note says prefer a BullMQ repeatable job over `@Cron` for anything that must run exactly once across instances — followed here.

## Design decision: role-gating without a role cookie

The access token is deliberately **in-memory only** (never in a cookie) per the existing security design (`docs/security.md`). `proxy.ts` therefore cannot decode a role from any cookie it can see. Two honest options:

1. Call the real API from the edge/node proxy on every request to `/creator/**` etc. — correct but adds a network round-trip to every navigation.
2. A **non-sensitive** `aurevia_role` cookie (not httpOnly needs, plain UX hint, set by the verify/active-role route handlers) used only for _coarse client-side/proxy redirect UX_ — the backend's `@Roles()` guard remains the actual authority on every API call regardless of what this cookie says, so spoofing it only gets you a client-side route that 403s on first data fetch.

Going with **option 2** and documenting it explicitly in code: it matches the spec's ask ("Middleware protects ... by role") without weakening the real authorization boundary, which stays server-side as it already is.

## Scope cuts (said plainly, not hidden)

Given the size of this spec (a multi-week feature in one build), these are deliberately simplified rather than silently skipped:

- **Payout slip PDF**: simple server-rendered HTML → PDF via a lightweight library, not a full headless-browser pipeline.
- **Email templates**: plain branded HTML template literals, no MJML/React-email tooling.
- **Lighthouse/axe**: run on the new pages I build, not retrofitted onto the entire existing site.
- **Hindi copy**: not in this build (spec itself defers this — "remaining TODOs: ... Hindi copy").
- Everything else in A–J is built for real, not mocked, and is listed as done/partial/missing above as the baseline this PR works from.
