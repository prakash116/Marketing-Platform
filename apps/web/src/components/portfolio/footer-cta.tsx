"use client";

import { ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";

import { ctaCopy, heroCopy } from "./copy";
import { HireDialog } from "./hire-dialog";

import type { PublicCreatorProfile } from "@aurevia/shared";
import type { Route } from "next";

/**
 * Closing band: "Want to work with <name>?" on a textured indigo-to-coral panel with
 * Hire + Connect. Hidden for the owner; the buttons follow the same viewer rules as the hero.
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
      className="relative isolate overflow-hidden rounded-3xl px-6 py-12 text-center text-white sm:px-10 lg:py-16"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-br from-[#312e81] via-[#4f46e5] to-[#c2410c]" />
        <div className="absolute -top-24 -left-20 size-80 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -right-16 -bottom-28 size-96 rounded-full bg-coral-500/40 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.5)_1px,transparent_1px)] [mask-image:linear-gradient(to_right,black,transparent_60%)] bg-size-[20px_20px] opacity-25" />
        {[520, 380, 240].map((size) => (
          <span
            key={size}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
            style={{ width: size, height: size }}
          />
        ))}
        <div className="absolute inset-0 bg-noise opacity-[0.15] mix-blend-overlay" />
      </div>

      <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-white/25 bg-white/10 px-3 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
        <Sparkles className="size-3.5 text-[#ffb39c]" aria-hidden="true" />
        {ctaCopy.eyebrow}
      </span>
      <h2 className="mt-4 font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-balance sm:text-[36px] sm:leading-11">
        {ctaCopy.title(profile.displayName)}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-6 text-white/80">{ctaCopy.body}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {role === "BUSINESS" ? (
          <Button
            size="lg"
            className="bg-white text-slate-900 hover:bg-white/90"
            onClick={() => setHireOpen(true)}
          >
            {heroCopy.hireMe}
          </Button>
        ) : (
          <Button size="lg" className="bg-white text-slate-900 hover:bg-white/90" asChild>
            <Link href={loginNext} prefetch={false}>
              {heroCopy.hireMe}
            </Link>
          </Button>
        )}
        <Button
          size="lg"
          className="border border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
          asChild
        >
          <Link href={role === null ? loginNext : "/creator/connections"} prefetch={false}>
            {heroCopy.connect}
          </Link>
        </Button>
      </div>
      <p className="mt-6 inline-flex items-center gap-1.5 text-[12px] text-white/70">
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        {ctaCopy.assurance}
      </p>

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
