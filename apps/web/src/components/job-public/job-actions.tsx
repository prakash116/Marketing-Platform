"use client";

import { formatINRCompact, type PublicJobDetail } from "@aurevia/shared";
import {
  Bookmark,
  BookmarkCheck,
  CalendarClock,
  CheckCircle2,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { closesLabel, daysLeft } from "@/components/jobs-board/public-job-card";
import { GRADIENT_BUTTON } from "@/components/portfolio/hero";
import { ShareMenu } from "@/components/portfolio/share-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { usePublicJobViewer, useToggleSaveJob } from "@/lib/api/public-jobs";
import { cn } from "@/lib/utils";

import { ApplyDialog } from "./apply-dialog";
import { jobPageCopy } from "./copy";

import type { Route } from "next";

const copy = jobPageCopy.actions;

type Mode = "loading" | "anonymous" | "owner" | "business" | "applied" | "apply" | "incomplete";

/**
 * Who is looking and what they can do. The page is server-rendered without a token, so until
 * the session (and, when signed in, the viewer state) loads, the `aurevia_role` cookie hint
 * decides whether to show a placeholder rather than the logged-out button.
 */
function useJobActions(job: PublicJobDetail, roleHint: string | null) {
  const { user, hydrated } = useSession();
  const signedIn = hydrated && !!user;
  const { viewer, ready } = usePublicJobViewer(job.id, signedIn);
  const role = hydrated ? (user?.activeRole ?? null) : roleHint;

  let mode: Mode;
  if (!hydrated && roleHint) mode = "loading";
  else if (!signedIn) mode = "anonymous";
  else if (!ready) mode = "loading";
  else if (viewer?.isOwner) mode = "owner";
  else if (role !== "CREATOR") mode = "business";
  else if (viewer?.alreadyApplied) mode = "applied";
  else if (viewer?.canApply) mode = "apply";
  else mode = "incomplete";

  const loginNext = `/login?next=${encodeURIComponent(`/jobs/${job.slug}`)}` as Route;
  return { mode, saved: viewer?.saved ?? false, isCreator: role === "CREATOR", loginNext };
}

function PrimaryAction({
  job,
  mode,
  loginNext,
  onApply,
  className,
}: {
  job: PublicJobDetail;
  mode: Mode;
  loginNext: Route;
  onApply: () => void;
  className?: string;
}) {
  switch (mode) {
    case "loading":
      return <Skeleton className={cn("h-12 rounded-lg", className)} />;
    case "anonymous":
      return (
        <Button size="lg" className={cn(GRADIENT_BUTTON, className)} asChild>
          <Link href={loginNext} prefetch={false}>
            {copy.loginToApply}
          </Link>
        </Button>
      );
    case "owner":
      return (
        <Button size="lg" variant="secondary" className={className} asChild>
          <Link href={`/business/jobs/${job.id}` as Route}>
            <Settings2 aria-hidden="true" /> {copy.manage}
          </Link>
        </Button>
      );
    case "applied":
      return (
        <Button size="lg" variant="secondary" className={className} asChild>
          <Link href="/creator/jobs/applications">
            <CheckCircle2 aria-hidden="true" className="text-success" /> {copy.applied}
          </Link>
        </Button>
      );
    case "apply":
      return (
        <Button size="lg" className={cn(GRADIENT_BUTTON, className)} onClick={onApply}>
          {copy.apply}
        </Button>
      );
    case "incomplete":
      return (
        <Button size="lg" variant="secondary" className={className} asChild>
          <Link href="/creator">{copy.finishProfile}</Link>
        </Button>
      );
    case "business":
      // Another business: nothing to apply to.
      return null;
  }
}

function SaveButton({
  jobId,
  saved,
  iconOnly = false,
}: {
  jobId: string;
  saved: boolean;
  iconOnly?: boolean;
}) {
  const toggle = useToggleSaveJob();
  const label = saved ? copy.saved : copy.save;
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <Button
      variant="secondary"
      size={iconOnly ? "icon" : "md"}
      className={iconOnly ? "size-12 shrink-0" : undefined}
      aria-pressed={saved}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      onClick={() =>
        toggle.mutate({ jobId, save: !saved }, { onError: () => toast.error(copy.saveFailed) })
      }
    >
      <Icon aria-hidden="true" className={saved ? "fill-primary text-primary" : undefined} />
      {iconOnly ? null : label}
    </Button>
  );
}

function hint(mode: Mode): string | null {
  if (mode === "owner") return copy.ownerHint;
  if (mode === "applied") return copy.appliedHint;
  if (mode === "incomplete") return copy.cannotApply;
  return null;
}

/** Desktop: the sticky card beside the brief with budget, deadline, Apply, Save and Share. */
export function JobActionCard({
  job,
  roleHint,
}: {
  job: PublicJobDetail;
  roleHint: string | null;
}) {
  const { mode, saved, isCreator, loginNext } = useJobActions(job, roleHint);
  const [applyOpen, setApplyOpen] = useState(false);
  const pageUrl = `${env.NEXT_PUBLIC_APP_URL}/jobs/${job.slug}`;
  const note = hint(mode);
  const urgent = daysLeft(job.applyBy) <= 2;

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_30px_60px_-40px_rgb(79_70_229/0.45)]">
      <div
        aria-hidden="true"
        className="h-1.5 bg-linear-to-r from-accent-500 via-violet-500 to-coral-500"
      />
      <div className="flex flex-col gap-4 p-5">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
            {jobPageCopy.budget}
          </p>
          <p className="mt-1 font-display text-[30px] leading-9 font-extrabold tracking-tight text-foreground tabular-nums">
            {jobPageCopy.budgetRange(
              formatINRCompact(job.budgetMinPaise),
              formatINRCompact(job.budgetMaxPaise),
            )}
          </p>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{jobPageCopy.budgetHint}</p>
          <p
            suppressHydrationWarning
            className={cn(
              "mt-3 inline-flex h-8 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold",
              urgent
                ? "bg-coral-500/10 text-coral-600 dark:text-[#ffb39c]"
                : "bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200",
            )}
          >
            {urgent ? (
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-coral-500" />
              </span>
            ) : (
              <CalendarClock className="size-4" aria-hidden="true" />
            )}
            {closesLabel(job.applyBy)}
          </p>
        </div>
        <PrimaryAction
          job={job}
          mode={mode}
          loginNext={loginNext}
          onApply={() => setApplyOpen(true)}
          className="w-full"
        />
        {note ? <p className="text-[13px] text-text-secondary">{note}</p> : null}
        <div className="flex gap-2 [&>*]:flex-1">
          {isCreator && mode !== "loading" ? <SaveButton jobId={job.id} saved={saved} /> : null}
          <ShareMenu url={pageUrl} text={copy.shareText(job.title)} />
        </div>
        <p className="flex items-start gap-2 rounded-2xl bg-muted/70 px-3.5 py-3 text-[12.5px] leading-5 text-muted-foreground dark:bg-white/[0.04]">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" aria-hidden="true" />
          {copy.assurance}
        </p>
        {mode === "apply" ? (
          <ApplyDialog job={job} open={applyOpen} onOpenChange={setApplyOpen} />
        ) : null}
      </div>
    </div>
  );
}

/** Phones: a sticky bottom bar with the budget, Apply and Save. Hidden for other businesses. */
export function JobMobileBar({ job, roleHint }: { job: PublicJobDetail; roleHint: string | null }) {
  const { mode, saved, isCreator, loginNext } = useJobActions(job, roleHint);
  const [applyOpen, setApplyOpen] = useState(false);
  if (mode === "business") return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-16px_40px_-24px_rgb(15_23_42/0.35)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-bold text-foreground tabular-nums">
            {jobPageCopy.budgetRange(
              formatINRCompact(job.budgetMinPaise),
              formatINRCompact(job.budgetMaxPaise),
            )}
          </p>
          <p suppressHydrationWarning className="truncate text-[12px] text-muted-foreground">
            {closesLabel(job.applyBy)}
          </p>
        </div>
        <PrimaryAction
          job={job}
          mode={mode}
          loginNext={loginNext}
          onApply={() => setApplyOpen(true)}
          className="h-12 shrink-0 px-5"
        />
        {isCreator && mode !== "loading" ? (
          <SaveButton jobId={job.id} saved={saved} iconOnly />
        ) : null}
      </div>
      {mode === "apply" ? (
        <ApplyDialog job={job} open={applyOpen} onOpenChange={setApplyOpen} />
      ) : null}
    </div>
  );
}
