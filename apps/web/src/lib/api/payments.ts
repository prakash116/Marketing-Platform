import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, apiBlob } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  BusinessInvoiceView,
  BusinessPaymentView,
  CursorMeta,
  PaymentStatus,
  SpendGroupBy,
  SpendReport,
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
    // Status flips on the admin side (verify / reject); never show a stale banner.
    staleTime: 0,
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
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.paymentsAll });
      void queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    },
  });
}

const PAGE_SIZE = 20;

/** Business: every UTR submission, newest first, optionally one status. */
export function useBusinessPayments(status?: PaymentStatus) {
  return useInfiniteQuery({
    queryKey: queryKeys.business.payments(status),
    queryFn: ({ pageParam }) =>
      api<PaginatedResponse<BusinessPaymentView, CursorMeta>>(
        `/businesses/me/payments${toQueryString({ status, cursor: pageParam, limit: PAGE_SIZE })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.hasMore ? (last.meta.nextCursor ?? undefined) : undefined,
  });
}

/** Business: GST invoices, newest first. */
export function useBusinessInvoices() {
  return useInfiniteQuery({
    queryKey: queryKeys.business.invoices,
    queryFn: ({ pageParam }) =>
      api<PaginatedResponse<BusinessInvoiceView, CursorMeta>>(
        `/businesses/me/invoices${toQueryString({ cursor: pageParam, limit: PAGE_SIZE })}`,
        { auth: true },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.hasMore ? (last.meta.nextCursor ?? undefined) : undefined,
  });
}

/**
 * Opens an invoice PDF. The tab is opened synchronously (inside the click) so pop-up blockers
 * allow it, then pointed at the short-lived signed URL once the API returns it.
 */
export function useOpenInvoicePdf() {
  return useMutation({
    mutationFn: async (invoiceId: string) => {
      const tab = window.open("", "_blank");
      try {
        const res = await api<ApiSuccess<{ url: string }>>(`/invoices/${invoiceId}/pdf`, {
          auth: true,
        });
        if (tab) tab.location.href = res.data.url;
        else window.location.assign(res.data.url);
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
}

export interface SpendFilters {
  /** `YYYY-MM-DD`, inclusive, IST. */
  from?: string;
  to?: string;
  groupBy: SpendGroupBy;
}

/** IST day bounds as ISO instants, so "to 31 Mar" includes the whole of 31 March. */
function spendParams({ from, to, groupBy }: SpendFilters) {
  return {
    groupBy,
    from: from ? new Date(`${from}T00:00:00+05:30`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999+05:30`).toISOString() : undefined,
  };
}

export function useSpendReport(filters: SpendFilters) {
  return useQuery({
    queryKey: queryKeys.business.spend({ ...filters }),
    queryFn: () =>
      api<ApiSuccess<SpendReport>>(
        `/businesses/me/reports/spend${toQueryString(spendParams(filters))}`,
        { auth: true },
      ),
    select: (response) => response.data,
    enabled: !filters.from || !filters.to || filters.from <= filters.to,
  });
}

/** Downloads the spend report as CSV (same filters as the screen). */
export async function downloadSpendCsv(filters: SpendFilters): Promise<void> {
  const blob = await apiBlob(
    `/businesses/me/reports/spend.csv${toQueryString(spendParams(filters))}`,
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `aurevia-spend-${filters.groupBy}${filters.from ? `-${filters.from}` : ""}${filters.to ? `-to-${filters.to}` : ""}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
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
