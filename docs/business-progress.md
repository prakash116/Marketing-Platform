# Business (client) side: progress

One line per task (see the task list in the brief).

- T0 done — docs/business-audit.md (full exists/partial/missing map, reuse map); docs/business-progress.md created; dev seed verified (2 businesses, OTP logins printed)
- T1 done — prisma/schema.prisma BusinessProfile extended (+migration business_profile_fields, data-safe billing_address→json, enums BusinessAccountType/BusinessStatus/TeamSize), shared/business.ts (slug/socials/billing/patch schemas + slugify, +spec), business.service.ts billing shim
