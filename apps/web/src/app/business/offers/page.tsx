"use client";

import { Search } from "lucide-react";
import Link from "next/link";

import { offersCopy as copy } from "@/components/offers/copy";
import { OffersList } from "@/components/offers/offers-list";
import { Button } from "@/components/ui/button";

/** /business/offers — direct offers I have sent, by tab; withdraw while pending. */
export default function BusinessOffersPage() {
  const findCreators = (
    <Button asChild>
      <Link href="/business/creators">
        <Search aria-hidden="true" />
        {copy.findCreators}
      </Link>
    </Button>
  );

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.businessTitle}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.businessSubtitle}</p>
        </div>
        {findCreators}
      </header>
      <OffersList side="business" label={copy.businessTitle} emptyAction={findCreators} />
    </div>
  );
}
