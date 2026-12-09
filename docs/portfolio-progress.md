# Creator portfolio: progress

One line per task (see the task list in the brief).

- T0 done — docs/portfolio-audit.md, docs/portfolio-progress.md
- T1 done — prisma/schema.prisma (+migration portfolio_profile_fields), shared/creator.ts, creator.serializer.ts, creators.service.ts, creators.controller.ts, tests
- T2 done — prisma/schema.prisma (+migration portfolio_experience, media purposes LOGO/CERTIFICATE), shared/portfolio.ts (+spec), shared/media.ts, media/image-pipeline.ts
- T3 done — prisma/schema.prisma (+migration portfolio_training), shared/portfolio.ts (+spec)
- T4 done — prisma/schema.prisma (CreatorSample extended in place, +migration portfolio_work_items), shared/creator.ts (SampleKind, limits, CreatorSampleView), shared/portfolio.ts (workItemSchema +spec), creator.include.ts, creator.serializer.ts
- T5 done — prisma/schema.prisma (PortfolioSettings: themeAccent, showClientNames, showFollowerCounts; +migration portfolio_settings with backfill), shared/portfolio.ts (sections, accents, normalizeSections +spec), auth/role-profiles.service.ts
- T6 done — creators/portfolio.service.ts, creators/portfolio.controller.ts, creators.module.ts, test/portfolio.e2e-spec.ts
- T7 done — creators/portfolio.service.ts (training CRUD, typed ordered-table adapter), creators/portfolio.controller.ts, test/portfolio.e2e-spec.ts
- T8 done — creators/portfolio.service.ts (work items CRUD/reorder/feature cap, importable contracts), creators/portfolio.controller.ts, shared/portfolio.ts (ImportableContract), test/portfolio.e2e-spec.ts
- T9 done — shared/portfolio.ts (score weights + computePortfolioScore +spec, settings view), creators/portfolio.service.ts (settings GET/PUT, score), creators/portfolio.controller.ts, test/portfolio.e2e-spec.ts
- T10 done — prisma/schema.prisma (ContractReview, Connection; +migration portfolio_reviews_connections), shared/creator.ts (public portfolio types, no row ids), creator.include.ts, creator.serializer.ts (sections/stats/work/experience/training/rateGroups/reviews/connections), public-creators.service.ts (viewer state outside the cache), tests
- T11 done — prisma/seed-portfolios.ts (db:seed:portfolios: 5 full portfolios + 1 sparse, thumbnails/certificates via the media pipeline, reviews on real contracts, accepted connections), package.json; public-creators.service.ts treats a pre-T10 cache entry as a miss
- T12 done — components/portfolio/sections.tsx (ordered section renderer +test), app/c/[username]/page.tsx (server fetch, generateMetadata with OG cover/avatar, notFound, role hint), app/c/[username]/copy.ts
- T13 done — components/portfolio/hero.tsx (cover/avatar ring/headline/location/languages/availability pill/stats strip/viewer-aware actions +test), hire-dialog.tsx (business invites to an open job), share-menu.tsx (copy link + WhatsApp), copy.ts; shared/creator.ts inviteId; page.tsx mounts the hero
- T14 done — components/portfolio/section-nav.tsx (sticky scroll-spy nav shown after the hero, horizontal on phones, +test), copy.ts navCopy, page.tsx sentinel + nav
- T15 done — components/portfolio/section-about.tsx (bio/chips/languages/work modes/audience snapshot +gender bar), section-social.tsx (platform cards, primary first, follower toggle, nofollow links), section-heading.tsx, copy.ts, page.tsx registry, tests
- T16 done — components/portfolio/section-work.tsx (featured row, kind/category filters, image lightbox, link cards with play overlay, campaign cards, metrics +test), copy.ts, page.tsx registry
- T17 done — components/portfolio/section-experience.tsx (timeline + training badge cards +tests), copy.ts, page.tsx registry
- T18 done — shared/money.ts formatINRCompact (+spec), components/portfolio/section-rates.tsx (grouped by platform, per-row Hire pre-selecting the deliverable, +tests), copy.ts, page.tsx registry
- T19 done — components/portfolio/section-reviews.tsx (rating average/count, review cards, connections avatars +tests), footer-cta.tsx (viewer-aware closing band, hidden for the owner), copy.ts, page.tsx
- T20 done — components/portfolio/mobile-bar.tsx (phone sticky Hire+Connect, hidden for the owner), page.tsx bottom padding; desktop/dark/mobile verified in the browser (Lighthouse run deferred to T29)
- T21 done — lib/api/portfolio.ts (settings/score/experience/training/work-items hooks), query-keys, creator nav Portfolio entry, components/portfolio-editor/section-list.tsx (switches + drag/arrow reorder +test), app/creator/portfolio/page.tsx (shell: Preview, Copy link, score, autosave status, display toggles, missing list); verified live sync against the public page
- T22 done — components/portfolio-editor/hero-about-panel.tsx (cover/avatar upload via the media pipeline, headline, availability + free-from date, work modes, audience snapshot), editor copy, page wiring; live edit verified against the public page
- T23 done — editor social panel reuses StepPlatforms (platform CRUD, primary flag); follower-count toggle already under Display
- T24 done — components/portfolio-editor/work-panel.tsx (add photo/reel/video/campaign with thumbnail+metrics, feature cap, reorder, delete with undo, import from completed projects); verified live (import, delete+undo)
- T25 done — components/portfolio-editor/experience-panel.tsx and training-panel.tsx (add/edit/delete/reorder, Present toggle, certificate upload); verified live (add+delete both)
- T26 done — rates panel reusing the onboarding rate-card form; read-only info panels for reviews and connections (commit 6565ebe; line added late with T29)
- T27 done — creator Home "Portfolio · X% complete" link via usePortfolioScore, nav entry (commit e81a48c; line added late with T29)
- T28 done — e2e/portfolio.spec.ts (editor→public journey incl. visibility, logged-out Hire→login + axe criticals, business invite from a rate row, mobile sticky bar; per-project phones slots 05–06, API-driven profile setup), ci.yml + local .env phone pool; editor accent chips wrap on phones. Known issue: two full page loads refreshing the rotating cookie concurrently can log the session out (reuse detection); spec waits for networkidle — a server-side rotation grace window needs a human decision.
- T29 done — 16 screenshots (3 public profiles + editor, desktop+mobile, light+dark) in apps/web/e2e/**screenshots**/portfolio/; READMEs updated; full checks: shared 79 / web 207 / api 144 / api-e2e 84 tests, Playwright 14 passed + 2 skipped, build + bundle budget ok (local lint/typecheck/build for api need no running node holding the Prisma query engine on Windows); Lighthouse run deferred.
- T4 done — shared/creator-search.ts (query schema + card), creator-search.service.ts (raw FTS query + hydrate, Redis 2 min per query hash), creator-search.controller.ts (GET /creators/search, BUSINESS), FTS/sort index migration, e2e 16 incl. 5k-creator perf < 200 ms
