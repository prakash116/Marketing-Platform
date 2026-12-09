-- Full-text + sort indexes for GET /creators/search. These expression indexes are not in
-- schema.prisma; when generating future migrations with `prisma migrate diff`, prune any
-- DROP INDEX it emits for them.
CREATE INDEX IF NOT EXISTS "creator_profiles_search_fts" ON "creator_profiles" USING GIN (
  to_tsvector('simple',
    coalesce("display_name", '') || ' ' || coalesce("headline", '') || ' ' ||
    coalesce("bio", '') || ' ' || coalesce("username", ''))
);

CREATE INDEX IF NOT EXISTS "creator_profiles_total_followers_idx" ON "creator_profiles" ("total_followers" DESC);

CREATE INDEX IF NOT EXISTS "creator_rates_creator_min_price_idx" ON "creator_rates" ("creator_id", "price_paise");
