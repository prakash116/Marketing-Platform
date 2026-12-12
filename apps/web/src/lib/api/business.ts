import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { type NavBadges } from "@/lib/nav";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  ApplicantActionInput,
  ApplicantView,
  BulkInviteInput,
  BulkInviteResult,
  BusinessDashboard,
  BusinessMe,
  ContractView,
  CreateJobInput,
  InviteCreatorInput,
  JobListItem,
  JobStatus,
  PaginatedResponse,
  ReviewDeliveryInput,
  UpdateBusinessInput,
} from "@aurevia/shared";

/** Business-side job posting, applicant review and delivery review. */

export type BusinessJobListItem = JobListItem & { applicantCount: number; status: JobStatus };

export function useBusinessMe() {
  return useQuery({
    queryKey: queryKeys.business.me,
    queryFn: () => api<ApiSuccess<BusinessMe>>("/business/me", { auth: true }),
    select: (response) => response.data,
  });
}

export function useUpdateBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateBusinessInput) =>
      api<ApiSuccess<BusinessMe>>("/business/me", { method: "PUT", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.me });
    },
  });
}

export function useBusinessJobs(status?: JobStatus) {
  return useQuery({
    queryKey: queryKeys.business.jobs(status),
    queryFn: () =>
      api<PaginatedResponse<BusinessJobListItem>>(
        `/business/jobs${toQueryString({ status, limit: 50 })}`,
        { auth: true },
      ),
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateJobInput) =>
      api<ApiSuccess<JobListItem>>("/business/jobs", { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["business", "jobs"] });
    },
  });
}

export function useCloseJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) =>
      api(`/business/jobs/${jobId}/close`, { method: "POST", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["business", "jobs"] });
    },
  });
}

export function useApplicants(jobId: string) {
  return useQuery({
    queryKey: queryKeys.business.applicants(jobId),
    queryFn: () =>
      api<PaginatedResponse<ApplicantView>>(`/business/jobs/${jobId}/applicants?limit=50`, {
        auth: true,
      }),
    enabled: Boolean(jobId),
  });
}

export function useActOnApplicant(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, ...body }: ApplicantActionInput & { applicationId: string }) =>
      api(`/business/jobs/${jobId}/applicants/${applicationId}`, {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.applicants(jobId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.contracts(jobId) });
    },
  });
}

export function useInviteCreator(jobId: string) {
  return useMutation({
    mutationFn: (body: InviteCreatorInput) =>
      api(`/business/jobs/${jobId}/invites`, { method: "POST", auth: true, body }),
  });
}

/** Invite many creators (a shortlist) to one open job; the result says who was skipped. */
export function useBulkInvite() {
  return useMutation({
    mutationFn: ({ jobId, ...body }: BulkInviteInput & { jobId: string }) =>
      api<ApiSuccess<BulkInviteResult>>(`/business/jobs/${jobId}/invites/bulk`, {
        method: "POST",
        auth: true,
        body,
      }),
  });
}

export function useContractsForJob(jobId: string) {
  return useQuery({
    queryKey: queryKeys.business.contracts(jobId),
    queryFn: () =>
      api<ApiSuccess<ContractView[]>>(`/business/jobs/${jobId}/contracts`, { auth: true }),
    select: (response) => response.data,
    enabled: Boolean(jobId),
  });
}

export function useReviewDelivery(contractId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReviewDeliveryInput) =>
      api(`/business/contracts/${contractId}/review`, { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.contract(contractId) });
    },
  });
}

/** `GET /businesses/me/dashboard` — cached 60 s server-side; unread counts are always fresh. */
export function useBusinessDashboard() {
  return useQuery({
    queryKey: queryKeys.business.dashboard,
    queryFn: () => api<ApiSuccess<BusinessDashboard>>("/businesses/me/dashboard", { auth: true }),
    select: (response) => response.data,
  });
}

/** Live nav counters, from the dashboard stats; the shell's socket listener refreshes them. */
export function useBusinessBadges(): NavBadges {
  const { data } = useQuery({
    queryKey: queryKeys.business.dashboard,
    queryFn: () => api<ApiSuccess<BusinessDashboard>>("/businesses/me/dashboard", { auth: true }),
    select: (response) => response.data.stats,
    refetchInterval: 60_000,
  });
  if (!data) return {};
  return {
    messages: data.unreadMessages,
    notifications: data.unreadNotifications,
    applications: data.applicationsToReview,
    payments: data.pendingPayments,
  };
}
