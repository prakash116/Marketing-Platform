import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import type { ApiSuccess, LookupsResponse } from "@aurevia/shared";

/** `GET /lookups` is public — no `auth: true` needed — and cached server-side
 *  for an hour, so this can afford a long client stale time too. */
export function useLookups() {
  return useQuery({
    queryKey: ["lookups"] as const,
    queryFn: () => api<ApiSuccess<LookupsResponse>>("/lookups"),
    select: (response) => response.data,
    staleTime: 60 * 60 * 1000,
  });
}
