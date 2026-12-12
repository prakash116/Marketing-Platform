import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  CreateOfferInput,
  OfferCounts,
  OfferTab,
  OfferView,
  PaginatedResponse,
} from "@aurevia/shared";

/** Direct offers: a business sends one to a creator (no job post); the creator accepts or declines. */

type Side = "business" | "creator";
const base: Record<Side, string> = {
  business: "/businesses/me/offers",
  creator: "/creators/me/offers",
};

export function useOffers(side: Side, tab: OfferTab) {
  return useQuery({
    queryKey: queryKeys.offers.list(side, tab),
    queryFn: () =>
      api<PaginatedResponse<OfferView>>(`${base[side]}${toQueryString({ tab, limit: 50 })}`, {
        auth: true,
      }),
    select: (response) => response.data,
  });
}

export function useOfferCounts(side: Side) {
  return useQuery({
    queryKey: queryKeys.offers.counts(side),
    queryFn: () => api<ApiSuccess<OfferCounts>>(`${base[side]}/counts`, { auth: true }),
    select: (response) => response.data,
  });
}

function useInvalidateOffers() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.offers.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  };
}

export function useSendOffer() {
  const invalidate = useInvalidateOffers();
  return useMutation({
    mutationFn: (body: CreateOfferInput) =>
      api<ApiSuccess<OfferView>>("/offers", { method: "POST", auth: true, body }),
    onSuccess: invalidate,
  });
}

/** withdraw (business) · accept / decline (creator). Accept returns the offer with its new contractId. */
export function useOfferAction() {
  const invalidate = useInvalidateOffers();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "withdraw" | "accept" | "decline" }) =>
      api<ApiSuccess<OfferView>>(`/offers/${id}/${action}`, { method: "POST", auth: true }),
    onSuccess: (_data, { action }) => {
      invalidate();
      if (action === "accept") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all });
      }
    },
  });
}
