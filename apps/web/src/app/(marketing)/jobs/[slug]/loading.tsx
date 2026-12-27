import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/** One job: a title band, the brief on the left, the apply card on the right. */
export default function JobDetailLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto max-w-400 px-4 pt-4 pb-32 lg:w-[92%] lg:px-0 lg:pt-6 lg:pb-20">
        <Block className="h-3.5 w-40 rounded-full" />
        <div className="mt-6 flex items-start gap-4">
          <Block className="size-16 shrink-0 rounded-2xl" />
          <div className="flex flex-1 flex-col gap-3">
            <Block className="h-9 w-3/4 max-w-2xl rounded-lg" />
            <div className="flex flex-wrap gap-2">
              <Block className="h-7 w-24 rounded-pill" />
              <Block className="h-7 w-28 rounded-pill" />
              <Block className="h-7 w-20 rounded-pill" />
            </div>
          </div>
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
          <div className="flex flex-col gap-8">
            <Lines count={5} lineClassName="h-4" />
            <Block className="h-6 w-48 rounded-md" />
            <Lines count={4} lineClassName="h-4" />
            <Block className="h-6 w-40 rounded-md" />
            <Lines count={3} lineClassName="h-4" />
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-24 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
              <Block className="h-8 w-32 rounded-md" />
              <Lines count={3} />
              <Block className="mt-2 h-12 w-full rounded-pill" />
            </div>
          </aside>
        </div>
      </div>
    </PageSkeleton>
  );
}
