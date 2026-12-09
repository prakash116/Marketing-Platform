# Business (client) side: progress

One line per task (see the task list in the brief).

- T0 done — docs/business-audit.md (full exists/partial/missing map, reuse map); docs/business-progress.md created; dev seed verified (2 businesses, OTP logins printed)
- T1 done — prisma/schema.prisma BusinessProfile extended (+migration business_profile_fields, data-safe billing_address→json, enums BusinessAccountType/BusinessStatus/TeamSize), shared/business.ts (slug/socials/billing/patch schemas + slugify, +spec), business.service.ts billing shim
- T2 done — business-profile.service.ts + businesses.controller.ts (GET/PATCH /businesses/me, slug available/suggest/set with 30-day cooldown, onboarding-step, GET/PUT billing, stored completion %), shared completion weights + views (+spec), test/businesses.e2e-spec.ts (13)
- T3 done — BusinessVerificationRequest (+migration business_verification), business-verification.service.ts, GET/POST /businesses/me/verification, scripts/admin-dev.ts (admin:dev: verify/reject payment, verify-business), e2e now 16
