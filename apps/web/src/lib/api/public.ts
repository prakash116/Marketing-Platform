import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

import { queryKeys } from "./query-keys";

import type { ApiSuccess, PublicViewerState } from "@aurevia/shared";

export type PublicPageKind = "creator" | "business";

const PATHS: Record<PublicPageKind, (handle: string) => string> = {
  creator: (username) => `/public/creators/${encodeURIComponent(username)}/viewer`,
  business: (slug) => `/public/businesses/${encodeURIComponent(slug)}/viewer`,
};

/**
 * How the signed-in visitor relates to a public page (self, connection, can message).
 * Public pages are server-rendered without the visitor's token, so their embedded `viewer` is
 * always the logged-out one; this hydrates the real state on the client. Pass the server's
 * value as `fallback` so buttons render immediately and update once this resolves.
 */
export function usePublicViewer(
  kind: PublicPageKind,
  handle: string,
  fallback: PublicViewerState,
  signedIn: boolean,
): PublicViewerState {
  const { data } = useQuery({
    queryKey: queryKeys.publicViewer(kind, handle),
    queryFn: () => api<ApiSuccess<PublicViewerState>>(PATHS[kind](handle), { auth: true }),
    select: (response) => response.data,
    enabled: signedIn,
    staleTime: 30_000,
  });
  return signedIn && data ? data : fallback;
}
