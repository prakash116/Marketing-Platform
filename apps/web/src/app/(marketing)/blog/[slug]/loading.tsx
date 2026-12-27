import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Centred article head, then the contents rail beside the text column. */
export default function PostLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5">
          <Block className="h-5 w-24 rounded-md" />
          <Block className="h-12 w-full rounded-xl sm:h-14 lg:h-16" />
          <Block className="h-12 w-2/3 rounded-xl sm:h-14 lg:h-16" />
          <Lines count={2} className="w-full items-center" lineClassName="h-4" />
          <Block className="h-4 w-64 rounded-full" />
        </div>
        <div className="mx-auto mt-12 grid max-w-5xl gap-12 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Block key={i} className="h-4 w-full rounded-full" />
            ))}
          </div>
          <div className="flex max-w-2xl flex-col gap-10">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i}>
                <Block className="h-8 w-2/3 rounded-lg" />
                <Lines count={5} className="mt-5" lineClassName="h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
