"use client";

import Link from "next/link";
import { useState } from "react";

import { MessageButton } from "@/components/chat/message-button";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { usePublicViewer } from "@/lib/api/public";

import { heroCopy } from "./copy";
import { HireDialog } from "./hire-dialog";

import type { PublicCreatorProfile } from "@aurevia/shared";
import type { Route } from "next";

/**
 * Phone-only sticky bottom bar with the two main actions. Hidden for the owner and on
 * ≥1024px screens (the hero's buttons are always in reach there).
 */
export function MobileActionBar({
  profile,
  roleHint,
}: {
  profile: PublicCreatorProfile;
  roleHint: string | null;
}) {
  const { user, hydrated } = useSession();
  const viewer = usePublicViewer("creator", profile.username, profile.viewer, hydrated && !!user);
  const [hireOpen, setHireOpen] = useState(false);

  const isSelf =
    viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  if (isSelf) return null;
  const role = hydrated ? (user?.activeRole ?? null) : roleHint;
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-5xl gap-2">
        {role === "BUSINESS" ? (
          <MessageButton
            target={{ creatorId: profile.inviteId }}
            canMessage={viewer.canMessage}
            ariaLabel={heroCopy.messageNamed(profile.displayName)}
            size="lg"
            className="h-12 flex-1 [&>button]:w-full"
          />
        ) : (
          <Button variant="secondary" className="h-12 flex-1" asChild>
            <Link href={role === null ? loginNext : "/creator/connections"} prefetch={false}>
              {heroCopy.connect}
            </Link>
          </Button>
        )}
        {role === "BUSINESS" ? (
          <Button className="h-12 flex-1" onClick={() => setHireOpen(true)}>
            {heroCopy.hireMe}
          </Button>
        ) : (
          <Button className="h-12 flex-1" asChild>
            <Link href={role === null ? loginNext : "/creator/jobs"} prefetch={false}>
              {heroCopy.hireMe}
            </Link>
          </Button>
        )}
      </div>

      {role === "BUSINESS" ? (
        <HireDialog
          open={hireOpen}
          onOpenChange={setHireOpen}
          creatorName={profile.displayName}
          inviteId={profile.inviteId}
        />
      ) : null}
    </div>
  );
}
