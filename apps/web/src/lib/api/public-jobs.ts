import { useInfiniteQuery, type InfiniteData } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { toJobBoardApiQuery, type JobBoardFilters } from "@/lib/job-board-params";

import type { PublicJobCard, PublicJobListMeta } from "@aurevia/shared";

/** One page of the public jobs board. */
export interface JobBoardPage {
  data: PublicJobCard[];
  meta: PublicJobListMeta;
}

export const jobBoardKey = (filters: JobBoardFilters) =>
  ["public", "jobs", toJobBoardApiQuery(filters)] as const;

/**
 * The board after its first page. The server renders page one (SEO, no spinner) and passes it
 * as `initialPage`; further pages load from the cursor as the visitor scrolls.
 */
export function usePublicJobs(filters: JobBoardFilters, initialPage: JobBoardPage) {
  return useInfiniteQuery({
    queryKey: jobBoardKey(filters),
    queryFn: ({ pageParam }) =>
      api<JobBoardPage>(`/public/jobs?${toJobBoardApiQuery(filters, pageParam)}`),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.nextCursor : undefined),
    initialData: {
      pages: [initialPage],
      pageParams: [null],
    } satisfies InfiniteData<JobBoardPage, string | null>,
    // The first page is as fresh as the server render; don't refetch it on mount.
    staleTime: 60_000,
  });
}
