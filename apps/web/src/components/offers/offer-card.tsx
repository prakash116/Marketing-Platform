"use client";

import { deliverableLabel, formatINRCompact, formatISTDate, type OfferView } from "@aurevia/shared";
import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { messageButtonCopy } from "@/components/chat/copy";
import { MessageButton } from "@/components/chat/message-button";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/client";
import { useOfferAction } from "@/lib/api/offers";
import { initials } from "@/lib/utils";

import { offersCopy as copy } from "./copy";

import type { Route } from "next";

type Action = "withdraw" | "accept" | "decline";

/**
 * One offer, from either side. The business sees the creator and can withdraw while it is
 * pending; the creator sees the business and can accept or decline. Accepted offers link to
 * the contract they created.
 */
export function OfferCard({ offer, side }: { offer: OfferView; side: "business" | "creator" }) {
  const act = useOfferAction();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [briefOpen, setBriefOpen] = useState(false);
  const pending = offer.status === "PENDING";

  const party =
    side === "business"
      ? {
          name: offer.creator.displayName ?? offer.creator.username ?? "",
          image: offer.creator.avatarUrl,
          href: offer.creator.username ? (`/c/${offer.creator.username}` as Route) : null,
          verified: offer.creator.isVerified,
          label: copy.to,
        }
      : {
          name: offer.business.name ?? "",
          image: offer.business.logoUrl,
          href: offer.business.slug ? (`/b/${offer.business.slug}` as Route) : null,
          verified: false,
          label: copy.from,
        };
  const contractHref = offer.contractId
    ? ((side === "business"
        ? `/business/contracts/${offer.contractId}`
        : `/creator/work/${offer.contractId}`) as Route)
    : null;
  const briefId = `offer-brief-${offer.id}`;

  const run = (action: Action) =>
    act.mutate(
      { id: offer.id, action },
      {
        onSuccess: () => {
          setConfirm(null);
          toast.success(copy.done[action]);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );

  const dates = [
    copy.sent(formatISTDate(offer.createdAt)),
    pending
      ? copy.expires(formatISTDate(offer.expiresAt))
      : offer.status === "EXPIRED"
        ? copy.expiredOn(formatISTDate(offer.expiresAt))
        : offer.respondedAt
          ? offer.status === "WITHDRAWN"
            ? copy.withdrawnOn(formatISTDate(offer.respondedAt))
            : copy.answered(formatISTDate(offer.respondedAt))
          : null,
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar>
            <AvatarImage src={party.image ?? undefined} alt="" />
            <AvatarFallback>{initials(party.name || "?")}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-foreground">{offer.title}</h3>
            <p className="flex items-center gap-1 text-[13px] text-muted-foreground">
              {party.href ? (
                <Link href={party.href} className="truncate hover:text-foreground hover:underline">
                  {party.label(party.name)}
                </Link>
              ) : (
                <span className="truncate">{party.label(party.name)}</span>
              )}
              {party.verified ? (
                <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              ) : null}
            </p>
          </div>
        </div>
        <StatusBadge status={offer.status} label={copy.status[offer.status]} />
      </div>

      <dl className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-[12px] text-muted-foreground">{copy.amount}</dt>
          <dd className="font-display text-[17px] font-bold text-foreground tabular-nums">
            {formatINRCompact(offer.amountPaise)}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-muted-foreground">{copy.deliverBy}</dt>
          <dd className="font-medium text-foreground">{formatISTDate(offer.deliverBy)}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="sr-only">{copy.deliverables}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {offer.deliverables.map((d) => (
              <span
                key={d}
                className="rounded-md bg-muted px-2 py-0.5 text-[12px] font-medium text-text-secondary"
              >
                {deliverableLabel(d)}
              </span>
            ))}
          </dd>
        </div>
      </dl>

      {offer.message ? (
        <p className="rounded-xl bg-muted p-3 text-[13px] whitespace-pre-line text-foreground">
          <span className="sr-only">{copy.message}: </span>
          {offer.message}
        </p>
      ) : null}

      <div>
        <button
          type="button"
          className="text-[13px] font-medium text-primary hover:underline"
          aria-expanded={briefOpen}
          aria-controls={briefId}
          onClick={() => setBriefOpen((v) => !v)}
        >
          {briefOpen ? copy.hideBrief : copy.showBrief}
        </button>
        {briefOpen ? (
          <p
            id={briefId}
            className="mt-1.5 text-[13px] leading-5 whitespace-pre-line text-text-secondary"
          >
            {offer.brief}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-[12px] text-muted-foreground">{dates.join(" · ")}</p>
        <div className="flex flex-wrap gap-2">
          {/* Any offer (even a declined one) lets the pair chat. */}
          <MessageButton
            target={
              side === "business"
                ? { creatorId: offer.creator.id }
                : { businessId: offer.business.id }
            }
            context={{ offerId: offer.id }}
            size="sm"
            variant="ghost"
            ariaLabel={messageButtonCopy.labelFor(party.name)}
          />
          {pending && side === "business" ? (
            <Button size="sm" variant="secondary" onClick={() => setConfirm("withdraw")}>
              {copy.withdraw}
            </Button>
          ) : null}
          {pending && side === "creator" ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => setConfirm("decline")}>
                {copy.decline}
              </Button>
              <Button size="sm" onClick={() => setConfirm("accept")}>
                {copy.accept}
              </Button>
            </>
          ) : null}
          {contractHref ? (
            <Button size="sm" variant="secondary" asChild>
              <Link href={contractHref}>{copy.openContract}</Link>
            </Button>
          ) : null}
        </div>
      </div>

      {confirm ? (
        <Dialog open onOpenChange={(open) => !open && setConfirm(null)}>
          <DialogContent
            title={
              confirm === "withdraw"
                ? copy.confirm.withdrawTitle
                : confirm === "accept"
                  ? copy.confirm.acceptTitle(offer.title)
                  : copy.confirm.declineTitle(offer.title)
            }
          >
            <p className="mt-2 text-[14px] text-text-secondary">
              {confirm === "withdraw"
                ? copy.confirm.withdrawBody(party.name)
                : confirm === "accept"
                  ? copy.confirm.acceptBody(formatINRCompact(offer.amountPaise))
                  : copy.confirm.declineBody}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                {confirm === "accept" ? copy.confirm.cancel : copy.confirm.keep}
              </Button>
              <Button
                variant={confirm === "accept" ? "primary" : "destructive"}
                loading={act.isPending}
                onClick={() => run(confirm)}
              >
                {copy[confirm]}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </li>
  );
}
