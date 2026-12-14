import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";
import { toQueryString } from "./query-string";

import type {
  ApiSuccess,
  BusinessBillingView,
  BusinessOnboardingStepInput,
  BusinessProfileMe,
  BusinessVerificationView,
  PatchBusinessProfileInput,
  SetBusinessSlugInput,
  SubmitBusinessVerificationInput,
  UpdateBusinessBillingInput,
} from "@aurevia/shared";

/** Own business profile (`/businesses/me/**`): onboarding wizard and profile editor. */

function useInvalidateProfile() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.profile });
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.me });
    void queryClient.invalidateQueries({ queryKey: queryKeys.business.dashboard });
  };
}

export function useBusinessProfile() {
  return useQuery({
    queryKey: queryKeys.business.profile,
    queryFn: () => api<ApiSuccess<BusinessProfileMe>>("/businesses/me", { auth: true }),
    select: (response) => response.data,
  });
}

export function usePatchBusinessProfile() {
  const invalidate = useInvalidateProfile();
  return useMutation({
    mutationFn: (body: PatchBusinessProfileInput) =>
      api<ApiSuccess<BusinessProfileMe>>("/businesses/me", { method: "PATCH", auth: true, body }),
    onSuccess: invalidate,
  });
}

/** Live check while typing; the owner's current slug counts as available. */
export function useBusinessSlugAvailability(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.business.slugAvailable(slug),
    queryFn: () =>
      api<ApiSuccess<{ available: boolean }>>(
        `/businesses/slug-available${toQueryString({ s: slug })}`,
        { auth: true },
      ),
    select: (response) => response.data,
    enabled,
    staleTime: 10_000,
  });
}

export function useSetBusinessSlug() {
  const invalidate = useInvalidateProfile();
  return useMutation({
    mutationFn: (body: SetBusinessSlugInput) =>
      api<ApiSuccess<BusinessProfileMe>>("/businesses/me/slug", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess: invalidate,
  });
}

export function useSetBusinessOnboardingStep() {
  const invalidate = useInvalidateProfile();
  return useMutation({
    mutationFn: (body: BusinessOnboardingStepInput) =>
      api<ApiSuccess<BusinessProfileMe>>("/businesses/me/onboarding-step", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess: invalidate,
  });
}

export function useBusinessBilling() {
  return useQuery({
    queryKey: queryKeys.business.billing,
    queryFn: () => api<ApiSuccess<BusinessBillingView>>("/businesses/me/billing", { auth: true }),
    select: (response) => response.data,
  });
}

export function useUpdateBusinessBilling() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateProfile();
  return useMutation({
    mutationFn: (body: UpdateBusinessBillingInput) =>
      api<ApiSuccess<BusinessBillingView>>("/businesses/me/billing", {
        method: "PUT",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.billing });
      invalidate();
    },
  });
}

/** Verification status + the reviewer's reason after a rejection. */
export function useBusinessVerification() {
  return useQuery({
    queryKey: queryKeys.business.verification,
    queryFn: () =>
      api<ApiSuccess<BusinessVerificationView>>("/businesses/me/verification", { auth: true }),
    select: (response) => response.data,
  });
}

/** Submit 1-3 private proof images (VERIFICATION media) for admin review. */
export function useSubmitBusinessVerification() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateProfile();
  return useMutation({
    mutationFn: (body: SubmitBusinessVerificationInput) =>
      api<ApiSuccess<BusinessVerificationView>>("/businesses/me/verification", {
        method: "POST",
        auth: true,
        body,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.business.verification });
      invalidate();
    },
  });
}
