import {
  IndustryHeroSkeleton,
  PageSkeleton,
  TimelineSectionSkeleton,
} from "@/components/skeletons/primitives";

/* One industry: hero with the scene's square, then the week of moments. */
export default function IndustryLoading() {
  return (
    <PageSkeleton className="flex-1">
      <IndustryHeroSkeleton />
      <TimelineSectionSkeleton rows={5} />
    </PageSkeleton>
  );
}
