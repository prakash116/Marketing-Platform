/** Redis cache keys shared between modules (so invalidation and reads agree). */
export const CacheKeys = {
  // v2: reviews/connections gained business slugs (T28).
  publicCreator: (username: string) => `public:creator:v2:${username.toLowerCase()}`,
  lookups: () => "lookups:v1",
  creatorSearch: (hash: string) => `search:creators:v2:${hash}`,
  // v2: payload gained `id` and `sections` (T27/T28); old entries are ignored.
  publicBusiness: (slug: string) => `public:business:v2:${slug.toLowerCase()}`,
  businessDashboard: (businessId: string) => `dashboard:business:${businessId}`,
  publicJobsVersion: () => "public:jobs:ver",
  publicJobsList: (version: number, hash: string) => `public:jobs:s2:v${version}:${hash}`,
  publicJob: (jobId: string) => `public:job:s2:${jobId}`,
} as const;

export const CacheTtl = {
  publicCreator: 10 * 60,
  lookups: 60 * 60,
  creatorSearch: 2 * 60,
  publicBusiness: 10 * 60,
  businessDashboard: 60,
  publicJobs: 2 * 60,
} as const;
