/** Redis cache keys shared between modules (so invalidation and reads agree). */
export const CacheKeys = {
  publicCreator: (username: string) => `public:creator:${username.toLowerCase()}`,
  lookups: () => "lookups:v1",
} as const;

export const CacheTtl = {
  publicCreator: 10 * 60,
  lookups: 60 * 60,
} as const;
