# Creator portfolio: audit (T0)

Branch `feat/creator-portfolio`. What exists today for the public page `/c/[username]` and the
dashboard editor, what each target section needs, and what the seeded creators have.
Progress per task is logged in `portfolio-progress.md`.

## What exists

### Data (`apps/api/prisma/schema.prisma`)

| Model                   | Fields relevant to the portfolio                                                                                                                                            | Notes                                                                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `CreatorProfile`        | `username`, `displayName`, `bio` (500), `avatarMediaId`, `coverMediaId`, `cityId` → `City { name, state }`, `languages[]`, `status`, `verificationStatus`, `totalFollowers` | No headline, availability, work modes, audience, state (comes from `City`). `dateOfBirth`, `gender` exist and must stay private.             |
| `CreatorPlatform`       | `platform`, `handle`, `url`, `followers`, `avgViews?`, `isPrimary`                                                                                                          | Already what the Social section needs; no engagement %.                                                                                      |
| `CreatorRate`           | `deliverable`, `customLabel?`, `pricePaise`, `note?`, `order`                                                                                                               | Rates exist; no platform grouping (derive from `Deliverable`).                                                                               |
| `CreatorSample`         | `kind IMAGE/LINK`, `mediaId?`, `url?`, `title?`, `platform?`, `order`                                                                                                       | Max 12. No brand, category, metrics, featured flag, thumbnail for links, contract link.                                                      |
| `PortfolioSettings`     | `template`, `themeColor?`, `sections Json` (`[]` default)                                                                                                                   | Model exists, **no rows** for any creator (`portfolio_settings` is empty), no service/endpoint, no `showClientNames` / `showFollowerCounts`. |
| `Contract` / `Delivery` | status, `agreedPaise`, `business`, `job.title`; `Delivery.feedback`                                                                                                         | Completed projects and client names are derivable. **No rating/review model.**                                                               |
| `ProfileView`           | one row per viewer-hash per day                                                                                                                                             | View recording works (`ProfileViewsService.record`).                                                                                         |
| —                       | —                                                                                                                                                                           | **No connections model** (`connections` module does not exist).                                                                              |

### API (`apps/api/src/modules/creators`)

- `GET /public/creators/:username` → `PublicCreatorProfile` (serializer `toPublic`): username, name,
  bio, avatar/cover URLs, city `{name, state}`, languages, types, categories, platforms, totalFollowers,
  rates, samples, isVerified, portfolioUrl. Only `ACTIVE` creators; Redis cache 10 min
  (`CacheKeys.publicCreator`), busted on profile writes and media processing; records a view.
  No viewer state, stats, experience, training, reviews, connections, section order.
- `/creators/me/**`: profile PATCH, username, onboarding step, platforms CRUD, types, categories,
  rates PUT, samples CRUD + order, payout, verification. All `@Roles(CREATOR)` + ownership scoped.
- Media: presign → S3 PUT → complete → BullMQ `processImage` (WebP + thumb). Purposes:
  AVATAR, COVER, SAMPLE, VERIFICATION (no logo/certificate purpose yet).
- Private-field serializer: `toPublic` is an allow-list; `creator.serializer.spec.ts` asserts no
  phone/PAN/DOB leak.

### Shared (`packages/shared/src/creator.ts`)

Zod schemas for every existing write; `PublicCreatorProfile`, `CreatorMe` types; `CREATOR_LIMITS`;
`PLATFORMS` (labels + hosts), `DELIVERABLES`, `detectPlatform(url)`; `formatINR` (always `.00`),
`formatFollowers`.

### Web

- `apps/web/src/app/c/[username]/page.tsx`: server component, fetches through `API_INTERNAL_URL`,
  `generateMetadata` (title/description/OG avatar), `notFound()` on 404. Renders cover, avatar
  (overlaps, clipped at the top), name + badge, `@username · city, state`, bio, chips, platform cards
  (text only, link out), rate list (`₹40,000.00`), samples grid. No nav, CTA, stats, experience,
  training, reviews, connections, share, viewer awareness.
- `apps/web/src/app/creator/portfolio/page.tsx`: `notFound()` placeholder. Sidebar has no link.
- `apps/web/src/app/creator/profile/page.tsx`: edits basics/platforms/niche/rates through the
  onboarding step components (`components/onboarding/step-*.tsx`) in dialogs. Reusable for the
  Social and Rates editors.
- `lib/api/creator.ts`: TanStack hooks for every `/creators/me/**` call; `queryKeys.profile.me`,
  `queryKeys.publicProfile(username)`.
- Business invite flow: `useInviteCreator(jobId)` + `InviteCreatorInput` exist; no dialog on the
  public page yet.
- `motion` 14.9 is installed; `globals.css` tokens cover light + dark.

## What is missing, per target section

| Section     | Data                                                                             | API                                    | Web (public)                                          | Web (editor)                           |
| ----------- | -------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| Hero        | headline, availability + availableFrom, state (via city), stats                  | stats in public payload, viewer state  | redesign, visible avatar, status pill, actions, share | hero editor                            |
| About       | workModes, audience Json, bio 500 → 1000                                         | —                                      | section                                               | about editor                           |
| Social      | (exists)                                                                         | —                                      | icon cards, primary first                             | reuse platforms form + follower toggle |
| Work        | kind/title/brand/category/metrics/featured/thumbnail/contractId on samples       | work-items CRUD + importable contracts | featured row, filters, lightbox, link cards           | work editor                            |
| Experience  | `CreatorExperience`                                                              | CRUD + reorder                         | timeline                                              | editor                                 |
| Training    | `CreatorTraining`                                                                | CRUD + reorder                         | badge cards                                           | editor                                 |
| Rates       | (exists)                                                                         | —                                      | grouped, `₹40,000`, per-row Hire                      | reuse rates form                       |
| Reviews     | **no model**: derive from completed contracts + `Delivery.feedback`; add rating  | public payload                         | section + empty state                                 | show/hide                              |
| Connections | **no model**                                                                     | count + preview                        | section                                               | show/hide                              |
| Settings    | `PortfolioSettings` rows, `showClientNames`, `showFollowerCounts`, `themeAccent` | GET/PUT + score                        | section renderer order/visibility                     | shell                                  |

## Seeded creators (local DB, `pnpm db:seed:dev` + the 10 imported influencers)

| username                                      | verified | platforms | rates | samples | completed projects | avatar |
| --------------------------------------------- | -------- | --------- | ----- | ------- | ------------------ | ------ |
| vikram.laughs                                 | yes      | 3         | 3     | 4       | 7                  | yes    |
| priya.eats                                    | yes      | 2         | 4     | 4       | 7                  | yes    |
| ananya.glam                                   | yes      | 2         | 4     | 3       | 7                  | yes    |
| kabir.travels                                 | yes      | 2         | 3     | 3       | 7                  | yes    |
| aisha.learns                                  | no       | 2         | 3     | 3       | 7                  | yes    |
| reyansh.bhatia, saanvi.joshi, … (seed-dev 20) | mixed    | 1–2       | 3     | 0       | 0–1                | no     |

Nobody has experience, training, reviews, connections or portfolio settings. T11 gives five of the
photo creators full portfolios and leaves one almost empty.

## Decisions

- Work items **extend `CreatorSample`** in place (new nullable columns + a `kind` enum extension),
  so existing samples keep working and no data copy is needed.
- Reviews: a `ContractReview` row (rating 1–5, text, by the business) written when a delivery is
  approved; the public page reads the latest 5.
- Connections: a minimal `Connection` model (requester, addressee, status) so the public count and
  preview are real; the full request/accept UI is out of this PR's scope.
