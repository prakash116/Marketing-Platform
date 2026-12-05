import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type {
  ApiSuccess,
  ExperienceInput,
  ExperienceView,
  ImportableContract,
  PortfolioScore,
  PortfolioSettingsView,
  ReorderInput,
  TrainingInput,
  TrainingView,
  CreatorSampleView,
  UpdatePortfolioProfileInput,
  UpdatePortfolioSettingsInput,
  UpdateWorkItemInput,
  WorkItemInput,
  CreatorMe,
} from "@aurevia/shared";

/**
 * Hooks for the portfolio editor (`/creator/portfolio`). Every mutation refreshes the
 * section it touched plus the completeness score; the public page itself is server-rendered,
 * so its cache is busted by the API on each write.
 */

export function usePortfolioSettings() {
  return useQuery({
    queryKey: queryKeys.portfolio.settings,
    queryFn: () => api<ApiSuccess<PortfolioSettingsView>>("/creators/me/portfolio", { auth: true }),
    select: (r) => r.data,
  });
}

export function usePortfolioScore() {
  return useQuery({
    queryKey: queryKeys.portfolio.score,
    queryFn: () => api<ApiSuccess<PortfolioScore>>("/creators/me/portfolio/score", { auth: true }),
    select: (r) => r.data,
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return (...keys: readonly (readonly string[])[]) => {
    for (const key of keys) void queryClient.invalidateQueries({ queryKey: key });
    void queryClient.invalidateQueries({ queryKey: queryKeys.portfolio.score });
  };
}

export function useUpdatePortfolioSettings() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: UpdatePortfolioSettingsInput) =>
      api<ApiSuccess<PortfolioSettingsView>>("/creators/me/portfolio", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess: () => invalidate(queryKeys.portfolio.settings),
  });
}

/** Hero/about fields (headline, availability, work modes, audience) live on the profile. */
export function useUpdatePortfolioProfile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: UpdatePortfolioProfileInput) =>
      api<ApiSuccess<CreatorMe>>("/creators/me/portfolio-profile", {
        method: "PATCH",
        auth: true,
        body,
      }),
    onSuccess: () => invalidate(queryKeys.profile.me),
  });
}

// ---- experience -----------------------------------------------------------------------------

export function useExperience() {
  return useQuery({
    queryKey: queryKeys.portfolio.experience,
    queryFn: () => api<ApiSuccess<ExperienceView[]>>("/creators/me/experience", { auth: true }),
    select: (r) => r.data,
  });
}

export function useExperienceMutations() {
  const invalidate = useInvalidate();
  const onSuccess = () => invalidate(queryKeys.portfolio.experience);
  const add = useMutation({
    mutationFn: (body: ExperienceInput) =>
      api<ApiSuccess<ExperienceView[]>>("/creators/me/experience", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: ExperienceInput & { id: string }) =>
      api<ApiSuccess<ExperienceView[]>>(`/creators/me/experience/${id}`, {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      api<ApiSuccess<ExperienceView[]>>(`/creators/me/experience/${id}`, {
        method: "DELETE",
        auth: true,
      }),
    onSuccess,
  });
  const reorder = useMutation({
    mutationFn: (body: ReorderInput) =>
      api<ApiSuccess<ExperienceView[]>>("/creators/me/experience/order", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess,
  });
  return { add, update, remove, reorder };
}

// ---- training -------------------------------------------------------------------------------

export function useTraining() {
  return useQuery({
    queryKey: queryKeys.portfolio.training,
    queryFn: () => api<ApiSuccess<TrainingView[]>>("/creators/me/training", { auth: true }),
    select: (r) => r.data,
  });
}

export function useTrainingMutations() {
  const invalidate = useInvalidate();
  const onSuccess = () => invalidate(queryKeys.portfolio.training);
  const add = useMutation({
    mutationFn: (body: TrainingInput) =>
      api<ApiSuccess<TrainingView[]>>("/creators/me/training", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: TrainingInput & { id: string }) =>
      api<ApiSuccess<TrainingView[]>>(`/creators/me/training/${id}`, {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      api<ApiSuccess<TrainingView[]>>(`/creators/me/training/${id}`, {
        method: "DELETE",
        auth: true,
      }),
    onSuccess,
  });
  const reorder = useMutation({
    mutationFn: (body: ReorderInput) =>
      api<ApiSuccess<TrainingView[]>>("/creators/me/training/order", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess,
  });
  return { add, update, remove, reorder };
}

// ---- work items -----------------------------------------------------------------------------

export function useWorkItems() {
  return useQuery({
    queryKey: queryKeys.portfolio.workItems,
    queryFn: () => api<ApiSuccess<CreatorSampleView[]>>("/creators/me/work-items", { auth: true }),
    select: (r) => r.data,
  });
}

export function useImportableContracts(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.portfolio.importable,
    queryFn: () =>
      api<ApiSuccess<ImportableContract[]>>("/creators/me/work-items/importable", { auth: true }),
    select: (r) => r.data,
    enabled,
  });
}

export function useWorkItemMutations() {
  const invalidate = useInvalidate();
  const onSuccess = () =>
    invalidate(queryKeys.portfolio.workItems, queryKeys.portfolio.importable, queryKeys.profile.me);
  const add = useMutation({
    mutationFn: (body: WorkItemInput) =>
      api<ApiSuccess<CreatorSampleView[]>>("/creators/me/work-items", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: UpdateWorkItemInput & { id: string }) =>
      api<ApiSuccess<CreatorSampleView[]>>(`/creators/me/work-items/${id}`, {
        method: "PATCH",
        auth: true,
        body,
      }),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      api<ApiSuccess<CreatorSampleView[]>>(`/creators/me/work-items/${id}`, {
        method: "DELETE",
        auth: true,
      }),
    onSuccess,
  });
  const reorder = useMutation({
    mutationFn: (body: ReorderInput) =>
      api<ApiSuccess<CreatorSampleView[]>>("/creators/me/work-items/order", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess,
  });
  return { add, update, remove, reorder };
}
