import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  EarningsLedgerEntry,
  EarningsSummary,
  PaginatedResponse,
  PayoutSlipView,
  PayoutTransactionView,
} from "@aurevia/shared";

export function useEarningsSummary() {
  return useQuery({
    queryKey: queryKeys.earnings.summary,
    queryFn: () =>
      api<ApiSuccess<EarningsSummary>>("/creators/me/earnings/summary", { auth: true }),
    select: (response) => response.data,
  });
}

export function useEarningsLedger() {
  return useQuery({
    queryKey: queryKeys.earnings.ledger,
    queryFn: () =>
      api<PaginatedResponse<EarningsLedgerEntry>>(
        `/creators/me/earnings/ledger${toQueryString({ limit: 50 })}`,
        { auth: true },
      ),
    select: (response) => response.data,
  });
}

export function usePayouts() {
  return useQuery({
    queryKey: queryKeys.earnings.payouts,
    queryFn: () =>
      api<PaginatedResponse<PayoutTransactionView>>(
        `/creators/me/payouts${toQueryString({ limit: 50 })}`,
        { auth: true },
      ),
    select: (response) => response.data,
  });
}

export function usePayoutSlip(payoutId: string) {
  return useQuery({
    queryKey: queryKeys.earnings.slip(payoutId),
    queryFn: () => api<ApiSuccess<PayoutSlipView>>(`/payouts/${payoutId}/slip`, { auth: true }),
    select: (response) => response.data,
  });
}
