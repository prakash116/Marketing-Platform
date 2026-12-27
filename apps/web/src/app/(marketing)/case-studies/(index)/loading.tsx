import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Title block, then three tall cards with a coloured cover band. */
export default function CaseStudiesLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <Block className="h-8 w-40 rounded-pill" />
        <Block className="mt-5 h-12 w-full max-w-2xl rounded-xl sm:h-14 lg:h-16" />
        <Lines count={3} className="mt-6 max-w-2xl" lineClassName="h-4" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-border">
              <Block className="h-40 rounded-none" />
              <div className="flex flex-col gap-3 p-6">
                <Block className="h-3.5 w-28 rounded-full" />
                <Block className="h-6 w-full rounded-md" />
                <Block className="h-6 w-4/5 rounded-md" />
                <Lines count={3} className="mt-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
