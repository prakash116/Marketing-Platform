"use client";

import { useSession } from "@/hooks/use-session";
import { usePublicViewer } from "@/lib/api/public";

import type { PublicBusinessProfile, PublicViewerState } from "@aurevia/shared";
import type { Route } from "next";

export type BusinessPageRole = "self" | "anonymous" | "creator" | "business";

export interface BusinessPageViewer {
  role: BusinessPageRole;
  viewer: PublicViewerState;
  /** `/login?next=/b/<slug>`: where logged-out actions send the visitor. */
  loginNext: Route;
}

/**
 * Who is looking at a public business page. The page is server-rendered without the visitor's
 * token, so before the session hydrates the `aurevia_role` cookie hint picks the buttons; the
 * owner is matched by business profile id because the SSR `viewer.isSelf` is always false.
 */
export function useBusinessViewer(
  profile: PublicBusinessProfile,
  roleHint: string | null,
): BusinessPageViewer {
  const { user, hydrated } = useSession();
  const viewer = usePublicViewer("business", profile.slug, profile.viewer, hydrated && !!user);
  const loginNext = `/login?next=${encodeURIComponent(`/b/${profile.slug}`)}` as Route;

  const activeRole = hydrated ? (user?.activeRole ?? null) : roleHint;
  const isSelf = viewer.isSelf || (hydrated && user?.profiles.business?.id === profile.id);

  let role: BusinessPageRole;
  if (isSelf) role = "self";
  else if (activeRole === "CREATOR") role = "creator";
  else if (activeRole === "BUSINESS") role = "business";
  else role = "anonymous";

  return { role, viewer, loginNext };
}
