import {
  CardGridSectionSkeleton,
  MarketingHeroSkeleton,
  PageSkeleton,
} from "@/components/skeletons/primitives";

/*
 * Hero, then a section of cards. Deliberately not placed at the route-group
 * level: a loading boundary above a dynamic route flushes a 200 before the
 * page can call notFound(), so `/jobs` (whose boundary would wrap `/jobs/[slug]`), `/c/[username]`
 * and `/b/[slug]` must stay outside any Suspense boundary. `/industries`
 * manages it by checking the slug in `[industry]/layout.tsx`, above that
 * segment's own loading file, with the index in its own route group.
 */
export default function MarketingLoading() {
  return (
    <PageSkeleton className="flex-1">
      <MarketingHeroSkeleton />
      <CardGridSectionSkeleton cards={3} />
    </PageSkeleton>
  );
}
