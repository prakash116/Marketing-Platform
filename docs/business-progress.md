# Business (client) side: progress

One line per task (see the task list in the brief).

- T0 done — docs/business-audit.md (full exists/partial/missing map, reuse map); docs/business-progress.md created; dev seed verified (2 businesses, OTP logins printed)
- T1 done — prisma/schema.prisma BusinessProfile extended (+migration business_profile_fields, data-safe billing_address→json, enums BusinessAccountType/BusinessStatus/TeamSize), shared/business.ts (slug/socials/billing/patch schemas + slugify, +spec), business.service.ts billing shim
- T2 done — business-profile.service.ts + businesses.controller.ts (GET/PATCH /businesses/me, slug available/suggest/set with 30-day cooldown, onboarding-step, GET/PUT billing, stored completion %), shared completion weights + views (+spec), test/businesses.e2e-spec.ts (13)
- T3 done — BusinessVerificationRequest (+migration business_verification), business-verification.service.ts, GET/POST /businesses/me/verification, scripts/admin-dev.ts (admin:dev: verify/reject payment, verify-business), e2e now 16
- T4 done — shared/creator-search.ts (query schema + card), creator-search.service.ts (raw FTS query + hydrate, Redis 2 min per query hash), creator-search.controller.ts (GET /creators/search, BUSINESS), FTS/sort index migration, e2e 16 incl. 5k-creator perf < 200 ms
- T5 done — Shortlist/ShortlistItem (+migration shortlists), shortlists.service/controller (CRUD, add/remove/note, 20-list & 200-creator caps, cards via cardsByIds), e2e 8
- T6 done — jobs business side completed: draft/publish, PATCH edit (no-hire rule, merged validation), duplicate, cancel, hire cap at creatorsNeeded, applicant sort (quote/followers/rating) + status filter + rating in card, referenceMediaIds (+migration job_reference_media, files on detail), shared updateJobSchema/applicantListQuerySchema, e2e business-jobs 8
- T7 done — Offer model + OfferStatus (+migrations offers, business_notification_types incl. all T14 types), offers module (POST /offers, business/creator lists, accept→Contract AWAITING_PAYMENT with offerId, decline, withdraw, 7-day expiry sweep on the scheduled queue), Contract.jobId nullable + ContractView.title fallback, web icon map + titles, e2e offers 8 (full api e2e 140 green); creator Offers tab UI lands with T23
- T8 done — ContractDispute (+migration contract_disputes), business-contracts.controller.ts (GET /businesses/me/contracts, POST /contracts/:id/approve|request-revision|cancel|dispute), cancel only AWAITING_PAYMENT, revision feedback required/max 2, disputes stored OPEN with DISPUTE_UPDATE notify, e2e 6
