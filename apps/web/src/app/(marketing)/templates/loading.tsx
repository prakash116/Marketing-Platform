import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Title, the filter box, then a three-column wall of cards. */
export default function TemplatesLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <Block className="h-8 w-32 rounded-pill" />
        <Block className="mt-5 h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
        <Lines count={2} className="mt-6 max-w-2xl" lineClassName="h-4" />
        <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-border p-5">
          {Array.from({ length: 2 }, (_, r) => (
            <div key={r} className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Block key={i} className="h-9 w-24 rounded-pill" />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-4 rounded-2xl border border-border p-5">
              <div className="flex gap-1.5">
                <Block className="h-6 w-20 rounded-pill" />
                <Block className="h-6 w-16 rounded-pill" />
              </div>
              <Block className="h-5 w-3/4 rounded-md" />
              <Block className="h-28 rounded-2xl" />
              <Block className="h-3.5 w-2/3 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
