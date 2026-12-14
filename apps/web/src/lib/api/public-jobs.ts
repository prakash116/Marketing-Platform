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
  CursorMeta,
  PublicJobCard,
  PublicJobListMeta,
  PublicJobViewer,
  SavedJobItem,
} from "@aurevia/shared";

/** One page of the public jobs board. */
export interface JobBoardPage {
  data: PublicJobCard[];
  meta: PublicJobListMeta;
}

export const jobBoardKey = (filters: JobBoardFilters) =>
  ["public", "jobs", toJobBoardApiQuery(filters)] as const;

/**
 * The jobs board. On /jobs the server renders page one (SEO, no spinner) and passes it as
 * `initialPage`; the creator dashboard fetches it in the browser. Further pages load from the
 * cursor as the visitor scrolls.
 */
export function usePublicJobs(filters: JobBoardFilters, initialPage?: JobBoardPage) {
  return useInfiniteQuery({
    queryKey: jobBoardKey(filters),
    queryFn: ({ pageParam }) =>
      api<JobBoardPage>(`/public/jobs?${toJobBoardApiQuery(filters, pageParam)}`),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.nextCursor : undefined),
    initialData: initialPage
      ? ({
          pages: [initialPage],
          pageParams: [null],
        } satisfies InfiniteData<JobBoardPage, string | null>)
      : undefined,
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

const SAVED_KEY = ["jobs", "saved"] as const;
const savedIdsKey = [...SAVED_KEY, "ids"] as const;

/** Ids of the creator's saved jobs, so board cards can show a filled bookmark. */
export function useSavedJobIds(enabled: boolean) {
  const query = useQuery({
    queryKey: savedIdsKey,
    queryFn: () => api<ApiSuccess<string[]>>("/creators/me/saved-jobs/ids", { auth: true }),
    select: (response) => new Set(response.data),
    enabled,
    staleTime: 60_000,
  });
  return query.data;
}

/** The creator's saved jobs, newest save first (closed jobs stay listed with their status). */
export function useSavedJobs() {
  return useInfiniteQuery({
    queryKey: [...SAVED_KEY, "list"],
    queryFn: ({ pageParam }) =>
      api<{ data: SavedJobItem[]; meta: CursorMeta }>(
        `/creators/me/saved-jobs?limit=20${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        { auth: true },
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.nextCursor : undefined),
  });
}

/**
 * Bookmark / un-bookmark a job (creators). Flips the job page and the board bookmarks at once,
 * then refetches. Pass the job id per call so one hook serves a whole list of cards.
 */
export function useToggleSaveJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, save }: { jobId: string; save: boolean }) =>
      api<ApiSuccess<{ saved: boolean }>>(`/jobs/${jobId}/save`, {
        method: save ? "POST" : "DELETE",
        auth: true,
      }),
    onMutate: ({ jobId, save }) => {
      queryClient.setQueryData<ApiSuccess<PublicJobViewer>>(jobViewerKey(jobId), (old) =>
        old ? { ...old, data: { ...old.data, saved: save } } : old,
      );
      queryClient.setQueryData<ApiSuccess<string[]>>(savedIdsKey, (old) =>
        old
          ? {
              ...old,
              data: save
                ? [jobId, ...old.data.filter((id) => id !== jobId)]
                : old.data.filter((id) => id !== jobId),
            }
          : old,
      );
    },
    onSettled: (_data, _error, { jobId }) => {
      void queryClient.invalidateQueries({ queryKey: jobViewerKey(jobId) });
      void queryClient.invalidateQueries({ queryKey: SAVED_KEY });
    },
  });
}
