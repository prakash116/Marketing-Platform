"use client";

import { formatISTDate, UserRole } from "@aurevia/shared";
import { ArchiveRestore, LogOut, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { restoreCopy as copy } from "@/components/business-settings/copy";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-session";
import { useBusinessDeletion, useRestoreBusiness } from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";
import { logout, switchActiveRole } from "@/lib/auth/session";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Shown instead of the dashboard while the business is soft-deleted: restore within the window,
 * or log out / switch to the creator side. The shell sends every other /business page here.
 */
export default function RestoreBusinessPage() {
  const router = useRouter();
  const { user } = useSession();
  const status = useBusinessDeletion();
  const restore = useRestoreBusiness();
  const [leaving, setLeaving] = useState<"logout" | "creator" | null>(null);
  // Read once: the page is only open for a moment, and day counts don't need to tick.
  const [now] = useState(() => Date.now());

  const restoreBy = status.data?.restoreBy ? new Date(status.data.restoreBy) : null;
  // 404/410: the profile was anonymised; a past restoreBy: it is about to be.
  const gone =
    (status.error instanceof ApiError && [404, 410].includes(status.error.status)) ||
    (restoreBy !== null && restoreBy.getTime() <= now);
  const daysLeft = restoreBy ? Math.max(1, Math.ceil((restoreBy.getTime() - now) / DAY_MS)) : 0;
  const hasCreator = user?.roles.includes(UserRole.CREATOR) ?? false;

  const exits = (
    <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
      {hasCreator ? (
        <Button
          variant="secondary"
          loading={leaving === "creator"}
          onClick={() => {
            setLeaving("creator");
            void switchActiveRole(UserRole.CREATOR)
              .then(() => router.replace("/creator"))
              .catch(() => setLeaving(null));
          }}
        >
          <UserRound aria-hidden="true" />
          {copy.switchToCreator}
        </Button>
      ) : null}
      <Button
        variant="ghost"
        loading={leaving === "logout"}
        onClick={() => {
          setLeaving("logout");
          void logout().then(() => router.replace("/login"));
        }}
      >
        <LogOut aria-hidden="true" />
        {copy.logOut}
      </Button>
    </div>
  );

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-soft-foreground">
          <ArchiveRestore className="size-7" aria-hidden="true" />
        </span>

        {status.isPending ? (
          <div className="mt-6 flex flex-col items-center gap-3" aria-busy="true">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-12 w-48" />
          </div>
        ) : status.isError && !gone ? (
          <div className="mt-6 flex flex-col items-center gap-3">
            <p className="text-[14px] text-destructive">{copy.loadFailed}</p>
            <Button variant="secondary" onClick={() => void status.refetch()}>
              {copy.retry}
            </Button>
            {exits}
          </div>
        ) : gone ? (
          <>
            <h1 className="mt-5 font-display text-[22px] leading-7 font-bold text-foreground">
              {copy.goneTitle}
            </h1>
            <p className="mt-2 text-[14px] text-text-secondary">{copy.goneBody}</p>
            <div className="mt-6">{exits}</div>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-display text-[22px] leading-7 font-bold text-foreground">
              {copy.title}
            </h1>
            <p className="mt-2 text-[14px] text-text-secondary">
              {status.data?.deletedAt ? copy.deletedOn(formatISTDate(status.data.deletedAt)) : null}{" "}
              {restoreBy
                ? copy.restoreUntil(formatISTDate(restoreBy.toISOString()), daysLeft)
                : null}
            </p>
            <p className="mt-3 text-[13px] text-text-secondary">{copy.whatComesBack}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">{copy.kept}</p>
            <Button
              size="lg"
              className="mt-6 w-full sm:w-auto"
              loading={restore.isPending}
              onClick={() => {
                // mutateAsync, not mutate callbacks: a successful restore flips the session,
                // which unmounts this page before per-call callbacks would run.
                restore
                  .mutateAsync()
                  .then(() => {
                    toast.success(copy.restored);
                    router.replace("/business");
                  })
                  .catch(() => {
                    toast.error(copy.restoreFailed);
                    void status.refetch();
                  });
              }}
            >
              <ArchiveRestore aria-hidden="true" />
              {copy.restore}
            </Button>
            <div className="mt-3">{exits}</div>
          </>
        )}
      </div>
    </main>
  );
}
