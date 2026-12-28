import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type { AdminDisputeItem, PaginatedResponse, ResolveDisputeInput } from "@aurevia/shared";

/** Admin: the open-disputes queue and the one action that closes an entry in it. */
export function useOpenDisputes() {
  return useQuery({
    queryKey: queryKeys.admin.disputes,
    queryFn: () =>
      api<PaginatedResponse<AdminDisputeItem>>("/admin/disputes?limit=50", { auth: true }),
  });
}

export function useResolveDispute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ disputeId, ...body }: ResolveDisputeInput & { disputeId: string }) =>
      api(`/admin/disputes/${disputeId}/resolve`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.disputes });
      // A release lands the contract in the payouts-due queue.
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.payoutsDue });
    },
  });
}
