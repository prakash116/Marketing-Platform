import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Title, then the featured card beside a list of three. */
export default function BlogLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <Block className="h-8 w-24 rounded-pill" />
        <Block className="mt-5 h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
        <Lines count={2} className="mt-6 max-w-2xl" lineClassName="h-4" />
        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14">
          <div className="overflow-hidden rounded-3xl border border-border">
            <Block className="h-56 rounded-none" />
            <div className="flex flex-col gap-4 p-7">
              <Block className="h-9 w-full rounded-lg" />
              <Block className="h-9 w-3/4 rounded-lg" />
              <Lines count={3} />
            </div>
          </div>
          <div className="flex flex-col divide-y divide-border border-y border-border">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex gap-5 py-6">
                <Block className="h-16 w-1.5 rounded-full" />
                <div className="flex flex-1 flex-col gap-2.5">
                  <Block className="h-4 w-16 rounded-md" />
                  <Block className="h-6 w-full rounded-md" />
                  <Lines count={2} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
