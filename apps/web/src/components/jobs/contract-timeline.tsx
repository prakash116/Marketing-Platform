import { ContractStatus, type ContractTimelineEntry } from "@aurevia/shared";
import { format } from "date-fns";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { humanizeStatus } from "./status-badge";

/** The declared enum order doubles as the visual step order (per jobs.ts's own comment on
 *  ContractStatus) — DISPUTED/CANCELLED/REFUNDED/REVISION_REQUESTED just render as side notes instead of
 *  a step, since they loop back rather than advance. */
const STEP_ORDER: ContractStatus[] = [
  ContractStatus.AWAITING_PAYMENT,
  ContractStatus.PAYMENT_SUBMITTED,
  ContractStatus.ACTIVE,
  ContractStatus.DELIVERED,
  ContractStatus.APPROVED,
  ContractStatus.PAYOUT_PENDING,
  ContractStatus.PAID_OUT,
];

export function ContractTimeline({
  timeline,
  currentStatus,
}: {
  timeline: ContractTimelineEntry[];
  currentStatus: ContractStatus;
}) {
  const reachedIndex = Math.max(...timeline.map((entry) => STEP_ORDER.indexOf(entry.status)), 0);
  const sideNote = timeline.find((entry) => entry.status === ContractStatus.REVISION_REQUESTED);

  return (
    <ol className="flex flex-col gap-0">
      {STEP_ORDER.map((status, index) => {
        const entry = timeline.find((e) => e.status === status);
        const done = index <= reachedIndex;
        const isLast = index === STEP_ORDER.length - 1;
        return (
          <li key={status} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden="true" /> : null}
              </span>
              {isLast ? null : (
                <span className={cn("w-px flex-1", done ? "bg-primary" : "bg-border")} />
              )}
            </div>
            <div className="pb-5">
              <p
                className={cn(
                  "text-[13px] font-semibold",
                  done ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {humanizeStatus(status)}
              </p>
              {entry ? (
                <p className="text-[12px] text-muted-foreground">
                  {format(new Date(entry.at), "d MMM yyyy, h:mm a")}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
      {currentStatus === ContractStatus.DISPUTED ||
      currentStatus === ContractStatus.CANCELLED ||
      currentStatus === ContractStatus.REFUNDED ? (
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
            !
          </span>
          <p className="text-[13px] font-semibold text-destructive-soft-foreground">
            {humanizeStatus(currentStatus)}
          </p>
        </li>
      ) : null}
      {sideNote ? (
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-warning text-warning-foreground">
            !
          </span>
          <p className="text-[13px] font-semibold text-warning-soft-foreground">
            {humanizeStatus(ContractStatus.REVISION_REQUESTED)} ·{" "}
            {format(new Date(sideNote.at), "d MMM yyyy, h:mm a")}
          </p>
        </li>
      ) : null}
    </ol>
  );
}
