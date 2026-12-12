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
  BusinessJobCounts,
  BusinessJobDetail,
  BusinessJobTab,
  ApplicantSort,
  ApplicationStatus,
  UpdateJobInput,
  BusinessMe,
  ContractView,
  CreateJobInput,
  InviteCreatorInput,
  BusinessJobListItem,
  JobListItem,
  JobStatus,
  PaginatedResponse,
  ReviewDeliveryInput,
  UpdateBusinessInput,
} from "@aurevia/shared";

/** Business-side job posting, applicant review and delivery review. */

export type { BusinessJobListItem } from "@aurevia/shared";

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

/** One list tab (open / draft / closed), newest first. */
export function useBusinessJobsTab(tab: BusinessJobTab) {
  return useQuery({
    queryKey: queryKeys.business.jobsTab(tab),
    queryFn: () =>
      api<PaginatedResponse<BusinessJobListItem>>(
        `/business/jobs${toQueryString({ tab, limit: 50 })}`,
        { auth: true },
      ),
    select: (response) => response.data,
  });
}

export function useBusinessJobCounts() {
  return useQuery({
    queryKey: queryKeys.business.jobCounts,
    queryFn: () => api<ApiSuccess<BusinessJobCounts>>("/business/jobs/counts", { auth: true }),
    select: (response) => response.data,
  });
}

/** One of my jobs, ownership-scoped (stats, reference files, ids for the edit wizard). */
export function useBusinessJob(id: string) {
  return useQuery({
    queryKey: queryKeys.business.job(id),
    queryFn: () => api<ApiSuccess<BusinessJobDetail>>(`/business/jobs/${id}`, { auth: true }),
    select: (response) => response.data,
    enabled: Boolean(id),
  });
}

/** Everything job-shaped on the business side: lists, counts, details, applicants. */
function useInvalidateJobs() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["business", "jobs"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
  };
}

export function useUpdateJob(id: string) {
  const invalidate = useInvalidateJobs();
  return useMutation({
    mutationFn: (body: UpdateJobInput) =>
      api<ApiSuccess<BusinessJobDetail>>(`/business/jobs/${id}`, {
        method: "PATCH",
        auth: true,
        body,
      }),
    onSuccess: invalidate,
  });
}

/** publish (draft -> open), duplicate (-> new draft), cancel (no hires) */
export function useJobAction() {
  const invalidate = useInvalidateJobs();
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "publish" | "duplicate" | "cancel" | "close";
    }) =>
      api<ApiSuccess<BusinessJobDetail | null>>(`/business/jobs/${id}/${action}`, {
        method: "POST",
        auth: true,
      }),
    onSuccess: invalidate,
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateJobInput) =>
      api<ApiSuccess<JobListItem>>("/business/jobs", { method: "POST", auth: true, body }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["business", "jobs"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
    },
  });
}

export function useApplicants(
  jobId: string,
  filters: { sort?: ApplicantSort; status?: ApplicationStatus } = {},
) {
  return useQuery({
    queryKey: [...queryKeys.business.applicants(jobId), filters],
    queryFn: () =>
      api<PaginatedResponse<ApplicantView>>(
        `/business/jobs/${jobId}/applicants${toQueryString({ ...filters, limit: 50 })}`,
        { auth: true },
      ),
    enabled: Boolean(jobId),
    placeholderData: (previous) => previous,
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
      void queryClient.invalidateQueries({ queryKey: ["business", "jobs"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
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
