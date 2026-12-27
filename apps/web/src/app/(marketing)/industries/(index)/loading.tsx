import {
  CardGridSectionSkeleton,
  IndustryHeroSkeleton,
  PageSkeleton,
} from "@/components/skeletons/primitives";

/*
 * The index: hero with a round scene placeholder, then the industry cards.
 * It sits in the `(index)` group so this boundary never wraps `[industry]`,
 * whose unknown slugs must stay real 404s (checked in the e2e spec).
 */
export default function IndustriesLoading() {
  return (
    <PageSkeleton className="flex-1">
      <IndustryHeroSkeleton />
      <CardGridSectionSkeleton cards={3} />
    </PageSkeleton>
  );
}
