import {
  PageSkeleton,
  MarketingHeroSkeleton,
  CardGridSectionSkeleton,
} from "@/components/skeletons/primitives";

/** Landing, about and the feature pages: hero, then a section of cards. */
export default function MarketingLoading() {
  return (
    <PageSkeleton className="flex-1">
      <MarketingHeroSkeleton />
      <CardGridSectionSkeleton cards={3} />
    </PageSkeleton>
  );
}
