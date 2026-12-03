import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type {
  ApiSuccess,
  PaymentPageView,
  PaymentView,
  PayoutBreakdown,
  PayoutTransactionView,
  RecordPayoutInput,
  RejectPaymentInput,
  SubmitPaymentInput,
  PaginatedResponse,
} from "@aurevia/shared";

/** Business: pay for a contract. Admin: verify payments and mark payouts paid.
 *  Not exported from @aurevia/shared — mirrors apps/api's AdminPaymentsService#PayoutDueItem. */
export interface PayoutDueItem {
  contractId: string;
  jobTitle: string;
  creatorName: string | null;
  businessName: string | null;
  breakdown: PayoutBreakdown;
}

export function usePaymentPage(contractId: string) {
  return useQuery({
    queryKey: queryKeys.business.payment(contractId),
    queryFn: () =>
      api<ApiSuccess<PaymentPageView>>(`/business/contracts/${contractId}/payment`, {
        auth: true,
      }),
    select: (response) => response.data,
    enabled: Boolean(contractId),
  });
}

export function useSubmitPayment(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitPaymentInput) =>
      api(`/business/contracts/${contractId}/payment`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.contract(contractId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.payment(contractId) });
    },
  });
}

export function usePendingPayments() {
  return useQuery({
    queryKey: queryKeys.admin.pendingPayments,
    queryFn: () => api<PaginatedResponse<PaymentView>>("/admin/payments?limit=50", { auth: true }),
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) =>
      api(`/admin/payments/${paymentId}/verify`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.pendingPayments });
    },
  });
}

export function useRejectPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ paymentId, ...body }: RejectPaymentInput & { paymentId: string }) =>
      api(`/admin/payments/${paymentId}/reject`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.pendingPayments });
    },
  });
}

export function usePayoutsDue() {
  return useQuery({
    queryKey: queryKeys.admin.payoutsDue,
    queryFn: () =>
      api<PaginatedResponse<PayoutDueItem>>("/admin/payouts-due?limit=50", { auth: true }),
  });
}

export function useMarkPayoutPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contractId, ...body }: RecordPayoutInput & { contractId: string }) =>
      api<ApiSuccess<PayoutTransactionView>>(`/admin/contracts/${contractId}/payout`, {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.payoutsDue });
    },
  });
}
