import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/* Article head, then the notebook's margin labels beside paragraphs. */
export default function CaseStudyLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto w-full max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <div className="max-w-3xl">
          <Block className="h-4 w-64 rounded-full" />
          <Block className="mt-4 h-12 w-full rounded-xl sm:h-14 lg:h-16" />
          <Block className="mt-3 h-12 w-3/4 rounded-xl sm:h-14 lg:h-16" />
          <Lines count={2} className="mt-5" lineClassName="h-4" />
          <Block className="mt-6 h-16 rounded-2xl" />
        </div>
        <div className="mt-14 grid gap-12 lg:grid-cols-[11rem_minmax(0,46rem)] lg:gap-16">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="contents">
              <Block className="h-3.5 w-24 rounded-full" />
              <Lines count={4} lineClassName="h-4" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
