import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type { ApiSuccess, CreatorDashboard } from "@aurevia/shared";

export function useCreatorDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => api<ApiSuccess<CreatorDashboard>>("/creators/me/dashboard", { auth: true }),
    select: (response) => response.data,
  });
}
