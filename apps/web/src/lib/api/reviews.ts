import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  CursorMeta,
  MyReviewView,
  MyReviewsSummary,
  PaginatedResponse,
  ReviewDirection,
} from "@aurevia/shared";

export type ReviewSide = "business" | "creator";

const base = (side: ReviewSide) =>
  side === "business" ? "/businesses/me/reviews" : "/creators/me/reviews";

export function useMyReviews(side: ReviewSide, direction: ReviewDirection) {
  return useInfiniteQuery({
    queryKey: queryKeys.reviews.list(side, direction),
    queryFn: ({ pageParam }) =>
      api<PaginatedResponse<MyReviewView, CursorMeta>>(
        `${base(side)}${toQueryString({ direction, cursor: pageParam, limit: 20 })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.hasMore ? (last.meta.nextCursor ?? undefined) : undefined,
  });
}

export function useMyReviewsSummary(side: ReviewSide) {
  return useQuery({
    queryKey: queryKeys.reviews.summary(side),
    queryFn: () => api<ApiSuccess<MyReviewsSummary>>(`${base(side)}/summary`, { auth: true }),
    select: (response) => response.data,
  });
}
