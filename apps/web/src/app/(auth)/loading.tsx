import { Block, Lines, PageSkeleton } from "@/components/skeletons/primitives";

/** Login and signup: one centred card. */
export default function AuthLoading() {
  return (
    <PageSkeleton className="flex min-h-dvh flex-1 items-center justify-center bg-card px-4">
      <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-border bg-background p-8">
        <Block className="size-10 rounded-xl" />
        <Block className="h-8 w-56 rounded-lg" />
        <Lines count={2} />
        <Block className="h-12 w-full rounded-xl" />
        <Block className="h-12 w-full rounded-pill" />
        <Block className="mx-auto h-3.5 w-48 rounded-full" />
      </div>
    </PageSkeleton>
  );
}
