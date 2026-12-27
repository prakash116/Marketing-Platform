import { Block, Lines, PageSkeleton, ProfileHeadSkeleton } from "@/components/skeletons/primitives";

/** A creator's public profile: head, then a portfolio grid beside a rate card. */
export default function PublicCreatorLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto max-w-400 px-4 pt-10 pb-32 sm:px-6 lg:w-[92%] lg:px-0 lg:pb-24">
        <ProfileHeadSkeleton />
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <div className="flex flex-col gap-8">
            <Lines count={3} lineClassName="h-4" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Block key={i} className="aspect-square rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
            <Block className="h-5 w-28 rounded-md" />
            <Block className="h-9 w-36 rounded-lg" />
            <Lines count={3} />
            <Block className="mt-2 h-12 w-full rounded-pill" />
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
