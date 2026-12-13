import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { toJobBoardApiQuery, type JobBoardFilters } from "@/lib/job-board-params";

import type {
  ApiSuccess,
  PublicJobCard,
  PublicJobListMeta,
  PublicJobViewer,
} from "@aurevia/shared";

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

export const jobViewerKey = (jobId: string) => ["public", "job-viewer", jobId] as const;

/**
 * The signed-in visitor's state on a public job page (owner / can apply / applied / saved).
 * The page is server-rendered without a token, so this runs in the browser; it also counts the
 * view. `ready` is false while a signed-in visitor's state is still loading, so the Apply bar
 * can show a placeholder instead of flashing the logged-out buttons.
 */
export function usePublicJobViewer(jobId: string, signedIn: boolean) {
  const query = useQuery({
    queryKey: jobViewerKey(jobId),
    queryFn: () => api<ApiSuccess<PublicJobViewer>>(`/public/jobs/${jobId}/viewer`, { auth: true }),
    select: (response) => response.data,
    enabled: signedIn,
    staleTime: 30_000,
  });
  return { viewer: signedIn ? query.data : undefined, ready: !signedIn || !query.isPending };
}

/** Bookmark / un-bookmark a job (creators). Updates the job page at once, then refetches. */
export function useToggleSaveJob(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (save: boolean) =>
      api<ApiSuccess<{ saved: boolean }>>(`/jobs/${jobId}/save`, {
        method: save ? "POST" : "DELETE",
        auth: true,
      }),
    onMutate: (save) => {
      queryClient.setQueryData<ApiSuccess<PublicJobViewer>>(jobViewerKey(jobId), (old) =>
        old ? { ...old, data: { ...old.data, saved: save } } : old,
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: jobViewerKey(jobId) });
      void queryClient.invalidateQueries({ queryKey: ["jobs", "saved"] });
    },
  });
}
