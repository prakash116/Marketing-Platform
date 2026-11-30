import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  ApplicationListQuery,
  ApplyToJobInput,
  ContractStatus,
  ContractView,
  InviteView,
  JobDetail,
  JobListItem,
  JobListQuery,
  MyApplicationView,
  PaginatedResponse,
  SubmitDeliveryInput,
} from "@aurevia/shared";

/** Creator-side job browsing, applications, invites and active work. */

export function useOpenJobs(filters: Partial<JobListQuery>) {
  return useQuery({
    queryKey: queryKeys.jobs.open(filters),
    queryFn: () =>
      api<PaginatedResponse<JobListItem>>(`/jobs${toQueryString(filters)}`, { auth: true }),
  });
}

export function useJobDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.jobs.detail(id),
    queryFn: () => api<ApiSuccess<JobDetail>>(`/jobs/${id}`, { auth: true }),
    select: (response) => response.data,
    enabled: Boolean(id),
  });
}

export function useApplyToJob(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ApplyToJobInput) =>
      api<ApiSuccess<MyApplicationView>>(`/jobs/${jobId}/apply`, {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.detail(jobId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all });
    },
  });
}

export function useMyApplications(status?: ApplicationListQuery["status"]) {
  return useQuery({
    queryKey: queryKeys.jobs.myApplications(status),
    queryFn: () =>
      api<PaginatedResponse<MyApplicationView & { jobTitle: string }>>(
        `/creators/me/applications${toQueryString({ status, limit: 50 })}`,
        { auth: true },
      ),
  });
}

export function useWithdrawApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (applicationId: string) =>
      api(`/applications/${applicationId}/withdraw`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all });
    },
  });
}

export function useMyInvites() {
  return useQuery({
    queryKey: queryKeys.jobs.myInvites,
    queryFn: () =>
      api<PaginatedResponse<InviteView>>("/creators/me/invites?limit=50", { auth: true }),
  });
}

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      api(`/invites/${inviteId}/accept`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all });
    },
  });
}

export function useDeclineInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      api(`/invites/${inviteId}/decline`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.myInvites });
    },
  });
}

/**
 * The backend route only validates `cursorQuerySchema` (no `status` field), so a `?status=`
 * query param would be stripped before it reaches the service even though
 * `JobsService#myContracts` itself accepts one — a backend gap, not fixed here (out of this
 * fork's scope). Filtering by status is done client-side on the full list instead.
 */
export function useMyContracts() {
  return useQuery({
    queryKey: queryKeys.jobs.myContracts(),
    queryFn: () =>
      api<PaginatedResponse<ContractView>>("/creators/me/contracts?limit=50", { auth: true }),
  });
}

export function useContract(id: string) {
  return useQuery({
    queryKey: queryKeys.jobs.contract(id),
    queryFn: () => api<ApiSuccess<ContractView>>(`/contracts/${id}`, { auth: true }),
    select: (response) => response.data,
    enabled: Boolean(id),
  });
}

export function useSubmitDelivery(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitDeliveryInput) =>
      api(`/contracts/${contractId}/deliveries`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.contract(contractId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.myContracts() });
    },
  });
}

export const activeContractStatuses: ContractStatus[] = [
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "ACTIVE",
  "DELIVERED",
  "REVISION_REQUESTED",
  "APPROVED",
  "PAYOUT_PENDING",
];
