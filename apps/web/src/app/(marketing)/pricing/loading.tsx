import { Block, HeadingBlock, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/** Pricing: heading, then three plan cards, the middle one taller. */
export default function PricingLoading() {
  return (
    <PageSkeleton className="flex-1">
      <section className="mx-auto max-w-400 px-4 pt-12 pb-16 sm:pt-16 lg:w-[92%] lg:px-0">
        <HeadingBlock centered className="mx-auto max-w-2xl" />
        <div className="mx-auto mt-12 grid max-w-5xl gap-5 lg:grid-cols-3 lg:items-end">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={
                i === 1
                  ? "flex flex-col gap-5 rounded-3xl border-2 border-border bg-card p-7 lg:pb-12"
                  : "flex flex-col gap-5 rounded-3xl border border-border bg-card p-7"
              }
            >
              <Block className="h-5 w-24 rounded-md" />
              <Block className="h-12 w-36 rounded-lg" />
              <Lines count={2} />
              <Block className="h-12 w-full rounded-pill" />
              <Lines count={5} className="pt-2" />
            </div>
          ))}
        </div>
      </section>
    </PageSkeleton>
  );
}
