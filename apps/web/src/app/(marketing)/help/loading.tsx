import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Centred title, the search pill, then a topic rail beside stacked question rows. */
export default function HelpLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <div className="flex flex-col items-center gap-5">
          <Block className="h-8 w-32 rounded-pill" />
          <Block className="h-12 w-full max-w-2xl rounded-xl sm:h-14" />
          <Block className="h-4 w-full max-w-md rounded-full" />
          <Block className="mt-2 h-14 w-full max-w-2xl rounded-pill" />
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
          <div className="flex gap-2 lg:flex-col">
            {Array.from({ length: 6 }, (_, i) => (
              <Block key={i} className="h-10 w-28 rounded-pill lg:w-full lg:rounded-xl" />
            ))}
          </div>
          <div className="flex flex-col gap-10">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i}>
                <Block className="h-7 w-48 rounded-lg" />
                <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
                  {Array.from({ length: 4 }, (_, j) => (
                    <div key={j} className="px-5 py-4">
                      <Lines count={1} lineClassName="h-4" className="[&>*]:w-3/4" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
