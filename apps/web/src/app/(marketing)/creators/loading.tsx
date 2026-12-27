import {
  CardSkeleton,
  FilterBarSkeleton,
  HeadingBlock,
  PageSkeleton,
} from "@/components/skeletons/primitives";

/** The creator directory: heading, search bar, a 3-up grid of photo cards. */
export default function CreatorsLoading() {
  return (
    <PageSkeleton className="flex-1">
      <section className="mx-auto max-w-400 px-4 py-12 sm:py-16 lg:w-[92%] lg:px-0">
        <HeadingBlock centered className="mx-auto max-w-2xl" />
        <FilterBarSkeleton className="mt-10" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} media lines={2} />
          ))}
        </div>
      </section>
    </PageSkeleton>
  );
}
