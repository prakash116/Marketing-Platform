import {
  Block,
  CardSkeleton,
  Lines,
  PageSkeleton,
  ProfileHeadSkeleton,
} from "@/components/skeletons/primitives";

/** A business's public page: head, about, and its open jobs. */
export default function PublicBusinessLoading() {
  return (
    <PageSkeleton className="flex-1">
      <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 pt-10 pb-32 sm:px-6 lg:gap-16 lg:pb-24">
        <ProfileHeadSkeleton />
        <div className="flex flex-col gap-4">
          <Block className="h-6 w-32 rounded-md" />
          <Lines count={4} lineClassName="h-4" />
        </div>
        <div className="flex flex-col gap-5">
          <Block className="h-6 w-40 rounded-md" />
          <div className="grid gap-5 sm:grid-cols-2">
            <CardSkeleton lines={3} />
            <CardSkeleton lines={3} />
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
