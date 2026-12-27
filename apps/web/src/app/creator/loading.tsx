import { PageSkeleton } from "@/components/skeletons/primitives";
import { AppPageBodySkeleton } from "@/components/skeletons/shell-skeleton";

/** Shown inside the shell while the next page's code and data arrive. */
export default function Loading() {
  return (
    <PageSkeleton>
      <AppPageBodySkeleton />
    </PageSkeleton>
  );
}
