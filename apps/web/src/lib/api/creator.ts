import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type {
  ApiSuccess,
  CreatePlatformInput,
  CreatorMe,
  IdsInput,
  OnboardingStepInput,
  PayoutInput,
  PayoutView,
  RatesInput,
  SetUsernameInput,
  UpdateCreatorInput,
  UpdatePlatformInput,
  UsernameAvailability,
  VerificationRequestInput,
  VerificationView,
} from "@aurevia/shared";

export function useCreatorMe() {
  return useQuery({
    queryKey: queryKeys.profile.me,
    queryFn: () => api<ApiSuccess<CreatorMe>>("/creators/me", { auth: true }),
    select: (response) => response.data,
  });
}

/** Every mutation below invalidates the same `GET /creators/me` cache entry — it is the one
 *  place completion%, missingItems and every sub-resource (platforms, rates, …) all live. */
function useCreatorMutation<TInput, TResponse = unknown>(
  path: string | ((input: TInput) => string),
  method: "PATCH" | "PUT" | "POST" | "DELETE",
  body: (input: TInput) => unknown = (input) => input,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) =>
      api<ApiSuccess<TResponse>>(typeof path === "function" ? path(input) : path, {
        method,
        auth: true,
        body: body(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.me });
    },
  });
}

export function useUpdateCreator() {
  return useCreatorMutation<UpdateCreatorInput>("/creators/me", "PATCH");
}

export function useUsernameAvailability(username: string, enabled: boolean) {
  return useQuery({
    queryKey: ["creator", "username-available", username] as const,
    queryFn: () =>
      api<ApiSuccess<UsernameAvailability>>(
        `/creators/username-available?u=${encodeURIComponent(username)}`,
        { auth: true },
      ),
    select: (response) => response.data,
    enabled: enabled && username.length >= 3,
    staleTime: 10_000,
  });
}

export function useSetUsername() {
  return useCreatorMutation<SetUsernameInput>("/creators/me/username", "PUT");
}

export function useSetOnboardingStep() {
  return useCreatorMutation<OnboardingStepInput>("/creators/me/onboarding-step", "PUT");
}

export function useAddPlatform() {
  return useCreatorMutation<CreatePlatformInput>("/creators/me/platforms", "POST");
}

export function useUpdatePlatform() {
  return useCreatorMutation<{ id: string; data: UpdatePlatformInput }>(
    (input) => `/creators/me/platforms/${input.id}`,
    "PATCH",
    (input) => input.data,
  );
}

export function useDeletePlatform() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<ApiSuccess<null>>(`/creators/me/platforms/${id}`, { method: "DELETE", auth: true }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.me });
    },
  });
}

export function useSetTypes() {
  return useCreatorMutation<IdsInput>("/creators/me/types", "PUT");
}

export function useSetCategories() {
  return useCreatorMutation<IdsInput>("/creators/me/categories", "PUT");
}

export function useSetRates() {
  return useCreatorMutation<RatesInput>("/creators/me/rates", "PUT");
}

export function useSetPayout() {
  return useCreatorMutation<PayoutInput, PayoutView>("/creators/me/payout", "PUT");
}

export function useRequestVerification() {
  return useCreatorMutation<VerificationRequestInput, VerificationView>(
    "/creators/me/verification",
    "POST",
  );
}
