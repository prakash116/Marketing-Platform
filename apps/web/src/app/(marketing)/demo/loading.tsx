import { Block, HeadingBlock, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Text and agenda on the left, the form card on the right: the same two columns as the page. */
export default function DemoLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto grid w-full max-w-400 gap-12 px-4 pt-10 pb-16 lg:w-[92%] lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16 lg:px-0 lg:pt-16">
        <div className="flex flex-col gap-5">
          <Block className="h-8 w-36 rounded-pill" />
          <Block className="h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
          <Block className="h-12 w-3/4 max-w-xl rounded-xl sm:h-14 lg:h-16" />
          <Lines count={3} className="mt-2 max-w-xl" lineClassName="h-4" />
          <div className="mt-10 flex flex-col gap-6 sm:flex-row">
            <Block className="size-36 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-4">
              <HeadingBlock />
              <Lines count={4} />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-5 rounded-3xl border border-border p-6 sm:p-8">
          <Block className="h-7 w-56 rounded-lg" />
          <Block className="h-4 w-72 max-w-full rounded-full" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Block key={i} className="h-11 rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 6 }, (_, i) => (
              <Block key={i} className="h-11 rounded-lg" />
            ))}
          </div>
          <Block className="h-24 rounded-lg" />
          <Block className="h-12 rounded-pill" />
        </div>
      </div>
    </PageSkeleton>
  );
}
