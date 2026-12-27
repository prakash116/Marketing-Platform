import {
  Block,
  FilterBarSkeleton,
  HeadingBlock,
  ListSkeleton,
  PageSkeleton,
} from "@/components/skeletons/primitives";

/** The jobs board: heading, filters, and a list of job rows with a side column. */
export default function JobsLoading() {
  return (
    <PageSkeleton className="flex-1">
      <section className="mx-auto max-w-400 px-4 pt-6 pb-16 lg:w-[92%] lg:px-0 lg:pt-8">
        <HeadingBlock className="max-w-2xl" />
        <FilterBarSkeleton className="mt-8" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <ListSkeleton rows={6} thumb="square" />
          <div className="hidden flex-col gap-4 lg:flex">
            <Block className="h-44 rounded-2xl" />
            <Block className="h-64 rounded-2xl" />
          </div>
        </div>
      </section>
    </PageSkeleton>
  );
}
