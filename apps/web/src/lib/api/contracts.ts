import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  BusinessContractSummary,
  BusinessContractTab,
  ContractReviewsView,
  ContractUpdateView,
  ContractView,
  PaginatedResponse,
  PostContractUpdateInput,
  RaiseDisputeInput,
  ReviewBusinessInput,
  ReviewCreatorInput,
} from "@aurevia/shared";

/** Contracts (T24): the business list + summary, contract actions, reviews, progress updates. */

export function useBusinessContracts(tab: BusinessContractTab, creatorId?: string) {
  return useQuery({
    queryKey: queryKeys.contracts.list(tab, creatorId),
    queryFn: () =>
      api<PaginatedResponse<ContractView>>(
        `/businesses/me/contracts${toQueryString({ tab: tab === "all" ? undefined : tab, creatorId, limit: 50 })}`,
        { auth: true },
      ),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
  });
}

export function useContractSummary(creatorId?: string) {
  return useQuery({
    queryKey: queryKeys.contracts.summary(creatorId),
    queryFn: () =>
      api<ApiSuccess<BusinessContractSummary>>(
        `/businesses/me/contracts/summary${toQueryString({ creatorId })}`,
        { auth: true },
      ),
    select: (response) => response.data,
    placeholderData: (previous) => previous,
  });
}

/** After any change to one contract: its detail, every list, and the dashboards. */
function useInvalidateContract(id: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.contract(id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export type ContractAction =
  | { action: "approve" }
  | { action: "request-revision"; feedback: string }
  | { action: "cancel" }
  | ({ action: "dispute" } & RaiseDisputeInput);

/** Business actions on a contract: approve, request a revision, cancel (before payment), dispute. */
export function useContractAction(id: string) {
  const invalidate = useInvalidateContract(id);
  return useMutation({
    mutationFn: ({ action, ...body }: ContractAction) =>
      api(`/contracts/${id}/${action}`, { method: "POST", auth: true, body }),
    onSuccess: invalidate,
  });
}

export function useContractReviews(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.contracts.reviews(id),
    queryFn: () => api<ApiSuccess<ContractReviewsView>>(`/contracts/${id}/reviews`, { auth: true }),
    select: (response) => response.data,
    enabled: Boolean(id) && enabled,
  });
}

/** Business → creator, or creator → business, once the contract is approved. */
export function useLeaveReview(id: string, side: "creator" | "business") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReviewCreatorInput | ReviewBusinessInput) =>
      api(`/contracts/${id}/review-${side}`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.contracts.reviews(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviews.all });
    },
  });
}

/** Creator: post a progress note (optionally with images) while working. */
export function usePostContractUpdate(id: string) {
  const invalidate = useInvalidateContract(id);
  return useMutation({
    mutationFn: (body: PostContractUpdateInput) =>
      api<ApiSuccess<ContractUpdateView>>(`/contracts/${id}/updates`, {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: invalidate,
  });
}
