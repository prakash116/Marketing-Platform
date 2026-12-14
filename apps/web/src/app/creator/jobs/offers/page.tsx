"use client";

import { CreatorJobsTabs } from "@/components/creator-jobs/jobs-tabs";
import { offersCopy } from "@/components/offers/copy";
import { OffersList } from "@/components/offers/offers-list";

/** /creator/jobs/offers — direct offers from businesses; accept (creates a contract) or decline. */
export default function CreatorOffersPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {offersCopy.creatorTitle}
      </h1>
      <CreatorJobsTabs value="offers" />
      <OffersList side="creator" label={offersCopy.creatorTitle} />
    </div>
  );
}
