import {
  formatINR,
  formatINRCompact,
  type CreatorSearchCard,
  type FeaturedReview,
  type PublicJobCard,
} from "@aurevia/shared";
import { BadgeCheck, Check, FileCheck2, MapPin, ShieldCheck, Star } from "lucide-react";
import Image from "next/image";

import { landingCopy } from "@/app/(marketing)/copy";
import { PublicJobCardView } from "@/components/jobs-board/public-job-card";
import { Badge } from "@/components/ui/badge";
import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import type { ReactNode } from "react";

const copy = landingCopy.workflow.mocks;
const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/** Demo amounts for the offer, payment and chat mocks (paise). The 18 % GST matches the API. */
export const DEMO_FEE_PAISE = 600_000;
export const DEMO_PLATFORM_FEE_PAISE = 60_000;
export const DEMO_GST_PAISE = Math.round(DEMO_PLATFORM_FEE_PAISE * 0.18);
export const DEMO_TOTAL_PAISE = DEMO_FEE_PAISE + DEMO_PLATFORM_FEE_PAISE + DEMO_GST_PAISE;

/** White card with the float shadow, shared by every mock so the panels read as one family. */
function MockCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-float",
        className,
      )}
    >
      {children}
    </div>
  );
}

function AvatarCircle({
  src,
  name,
  size = 44,
}: {
  src: string | null | undefined;
  name: string;
  size?: number;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-display text-[16px] font-bold text-primary-soft-foreground"
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={`${size}px`}
          unoptimized={unoptimized}
          className="object-cover"
        />
      ) : (
        name.slice(0, 1)
      )}
    </span>
  );
}

function creatorName(creator: CreatorSearchCard): string {
  return creator.displayName ?? creator.username ?? "";
}

/** Step 1: three real creators with a "Shortlisted" tick on each. */
export function ShortlistMock({ creators }: { creators: CreatorSearchCard[] }) {
  return (
    <MockCard>
      <p className="text-[13px] font-semibold text-muted-foreground">{copy.shortlistTitle}</p>
      <ul className="mt-3 flex flex-col divide-y divide-border">
        {creators.map((creator) => (
          <li key={creator.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <AvatarCircle src={creator.avatarUrl} name={creatorName(creator)} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[15px] leading-5 font-semibold text-foreground">
                <span className="truncate">{creatorName(creator)}</span>
                {creator.isVerified ? (
                  <BadgeCheck className="size-4 shrink-0 text-accent-600" aria-hidden="true" />
                ) : null}
              </p>
              <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
                {creator.city ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden="true" />
                    {creator.city.name}
                  </span>
                ) : null}
                {creator.startingPricePaise !== null ? (
                  <span className="hidden sm:inline">
                    {copy.from(formatINRCompact(creator.startingPricePaise))}
                  </span>
                ) : null}
              </p>
            </div>
            <Badge variant="success">
              <Check className="size-3" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{copy.shortlisted}</span>
            </Badge>
          </li>
        ))}
      </ul>
    </MockCard>
  );
}

/** Step 2: the newest open job as the real board card, or a direct offer to a real creator. */
export function BriefMock({
  job,
  creator,
}: {
  job: PublicJobCard | null;
  creator: CreatorSearchCard | null;
}) {
  if (job) {
    return (
      <PublicJobCardView job={job} headingLevel="h3" className="mx-auto max-w-md shadow-float" />
    );
  }
  return (
    <MockCard>
      <p className="text-[13px] font-semibold text-muted-foreground">{copy.offerTitle}</p>
      <div className="mt-3 flex items-center gap-3">
        {creator ? <AvatarCircle src={creator.avatarUrl} name={creatorName(creator)} /> : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-foreground">
            {creator ? copy.offerTo(creatorName(creator)) : copy.offerTitle}
          </p>
          <p className="text-[12px] text-muted-foreground">{copy.offerDeliverable}</p>
        </div>
        <Badge variant="primary">{copy.offerSent}</Badge>
      </div>
      <dl className="mt-4 flex items-center justify-between rounded-xl bg-muted px-4 py-3 text-[14px]">
        <dt className="text-muted-foreground">{copy.offerBudget}</dt>
        <dd className="font-semibold text-foreground tabular-nums">{formatINR(DEMO_FEE_PAISE)}</dd>
      </dl>
    </MockCard>
  );
}

/** Step 3: a three-message thread in the real bubble styles, ending in an agreed badge. */
export function ChatMock({ creator }: { creator: CreatorSearchCard | null }) {
  return (
    <MockCard>
      {creator ? (
        <div className="mb-3 flex items-center gap-2 border-b border-border pb-3">
          <AvatarCircle src={creator.avatarUrl} name={creatorName(creator)} size={32} />
          <p className="text-[14px] font-semibold text-foreground">{creatorName(creator)}</p>
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {copy.chatMessages.map((message, index) => {
          const mine = message.from === "business";
          return (
            <li key={index} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <p
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2 text-[14px] leading-5",
                  mine
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm bg-muted text-foreground",
                )}
              >
                {message.text}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex justify-center">
        <Badge variant="success">
          <Check className="size-3" aria-hidden="true" />
          {copy.chatAgreed}
        </Badge>
      </p>
    </MockCard>
  );
}

/** Step 4: the payment breakdown with the escrow status. */
export function PayMock() {
  const rows = [
    [copy.payCreatorFee, DEMO_FEE_PAISE],
    [copy.payPlatformFee, DEMO_PLATFORM_FEE_PAISE],
    [copy.payGst, DEMO_GST_PAISE],
  ] as const;
  return (
    <MockCard>
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted-foreground">{copy.payTitle}</p>
        <Badge variant="success">
          <ShieldCheck className="size-3" aria-hidden="true" />
          {copy.payStatus}
        </Badge>
      </div>
      <dl className="mt-4 flex flex-col gap-2 text-[14px]">
        {rows.map(([label, paise]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-foreground tabular-nums">{formatINR(paise)}</dd>
          </div>
        ))}
        <div className="mt-1 flex justify-between border-t border-border pt-3 text-[16px] font-semibold">
          <dt className="text-foreground">{copy.payTotal}</dt>
          <dd className="text-foreground tabular-nums">{formatINR(DEMO_TOTAL_PAISE)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-success-soft px-4 py-3 text-[13px] text-success-soft-foreground">
        <span className="shrink-0 font-semibold whitespace-nowrap">{copy.payVia}</span>
        <span className="text-right">{copy.payRelease}</span>
      </div>
    </MockCard>
  );
}

/** Step 5: delivered files plus a real 5★ review from a consenting creator. */
export function DeliverMock({ review }: { review: FeaturedReview | null }) {
  return (
    <MockCard>
      <div className="flex items-center gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-success-soft text-success-soft-foreground">
          <FileCheck2 className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[15px] font-semibold text-foreground">{copy.deliverTitle}</p>
          <p className="text-[12px] text-muted-foreground">{copy.deliverFiles}</p>
        </div>
      </div>
      {review ? (
        <figure className="mt-4 rounded-xl bg-muted p-4">
          <div
            className="flex items-center gap-0.5 text-coral-500"
            aria-label={copy.reviewLabel(review.rating)}
            role="img"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index}
                className={cn("size-4", index < review.rating ? "fill-current" : "opacity-30")}
                aria-hidden="true"
              />
            ))}
          </div>
          <blockquote className="mt-2 text-[14px] leading-6 text-foreground">
            “{review.text}”
          </blockquote>
          <figcaption className="mt-3 flex items-center gap-2 text-[12px] text-muted-foreground">
            <AvatarCircle src={review.business.logoUrl} name={review.business.name} size={24} />
            <span className="truncate">{review.business.name}</span>
          </figcaption>
        </figure>
      ) : null}
    </MockCard>
  );
}
