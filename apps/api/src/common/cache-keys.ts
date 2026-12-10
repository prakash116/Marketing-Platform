/** Redis cache keys shared between modules (so invalidation and reads agree). */
export const CacheKeys = {
  publicCreator: (username: string) => `public:creator:${username.toLowerCase()}`,
  lookups: () => "lookups:v1",
  creatorSearch: (hash: string) => `search:creators:${hash}`,
  publicBusiness: (slug: string) => `public:business:${slug.toLowerCase()}`,
  businessDashboard: (businessId: string) => `dashboard:business:${businessId}`,
} as const;

export const CacheTtl = {
  publicCreator: 10 * 60,
  lookups: 60 * 60,
  creatorSearch: 2 * 60,
  publicBusiness: 10 * 60,
  businessDashboard: 60,
} as const;
