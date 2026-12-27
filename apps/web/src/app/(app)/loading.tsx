import { PageSkeleton } from "@/components/skeletons/primitives";
import { AppPageBodySkeleton } from "@/components/skeletons/shell-skeleton";

export default function DashboardLoading() {
  return (
    <PageSkeleton className="px-4 py-5 lg:px-8 lg:py-8">
      <AppPageBodySkeleton />
    </PageSkeleton>
  );
}
