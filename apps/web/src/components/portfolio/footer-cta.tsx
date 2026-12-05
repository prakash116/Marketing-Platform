"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";

import { ctaCopy, heroCopy } from "./copy";
import { HireDialog } from "./hire-dialog";

import type { PublicCreatorProfile } from "@aurevia/shared";
import type { Route } from "next";

/**
 * Closing band: "Want to work with <name>?" with Hire + Connect. Hidden for the owner;
 * the buttons follow the same viewer rules as the hero.
 */
export function FooterCta({ profile }: { profile: PublicCreatorProfile }) {
  const { user, hydrated } = useSession();
  const [hireOpen, setHireOpen] = useState(false);

  const isSelf =
    profile.viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  if (isSelf) return null;
  const role = hydrated ? (user?.activeRole ?? null) : null;
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  return (
    <section
      aria-label={ctaCopy.title(profile.displayName)}
      className="rounded-3xl bg-linear-to-br from-brand-panel-from to-brand-panel-to px-6 py-10 text-center sm:px-10"
    >
      <h2 className="font-display text-[24px] leading-8 font-bold text-primary-foreground sm:text-[28px]">
        {ctaCopy.title(profile.displayName)}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-primary-foreground/75">{ctaCopy.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {role === "BUSINESS" ? (
          <Button size="lg" variant="accent" onClick={() => setHireOpen(true)}>
            {heroCopy.hireMe}
          </Button>
        ) : (
          <Button size="lg" variant="accent" asChild>
            <Link href={loginNext} prefetch={false}>
              {heroCopy.hireMe}
            </Link>
          </Button>
        )}
        <Button
          size="lg"
          className="border border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
          asChild
        >
          <Link href={role === null ? loginNext : "/creator/connections"} prefetch={false}>
            {heroCopy.connect}
          </Link>
        </Button>
      </div>

      {role === "BUSINESS" ? (
        <HireDialog
          open={hireOpen}
          onOpenChange={setHireOpen}
          creatorName={profile.displayName}
          inviteId={profile.inviteId}
        />
      ) : null}
    </section>
  );
}
