import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Draft banner, document head, then the contents rail beside the text. */
export default function LegalLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <Block className="h-14 rounded-2xl" />
        <div className="mt-10 max-w-3xl">
          <Block className="h-4 w-48 rounded-full" />
          <Block className="mt-4 h-12 w-2/3 rounded-xl sm:h-14" />
          <Lines count={2} className="mt-5" lineClassName="h-4" />
        </div>
        <Block className="mt-12 h-48 rounded-2xl" />
        <div className="mt-12 grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-3">
            {Array.from({ length: 8 }, (_, i) => (
              <Block key={i} className="h-3.5 w-full rounded-full" />
            ))}
          </div>
          <div className="flex max-w-2xl flex-col gap-10">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i}>
                <Block className="h-7 w-1/2 rounded-lg" />
                <Lines count={4} className="mt-4" lineClassName="h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
