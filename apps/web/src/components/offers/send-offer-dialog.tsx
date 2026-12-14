"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { sendOfferCopy as copy } from "./copy";
import { SendOfferForm, type OfferRate } from "./send-offer-form";

/** Confirmation shown in place of the form once the offer is out. */
export function OfferSent({ creatorName, onDone }: { creatorName: string; onDone: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
      <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
        <Check className="size-6" aria-hidden="true" />
      </span>
      <p className="text-[15px] font-semibold text-foreground">{copy.sentTitle}</p>
      <p className="text-[13px] text-muted-foreground">{copy.sentBody(creatorName)}</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onDone}>
          {copy.done}
        </Button>
        <Button asChild>
          <Link href="/business/offers">{copy.viewOffers}</Link>
        </Button>
      </div>
    </div>
  );
}

/** "Send offer" from search cards and shortlists (the portfolio uses the Hire dialog's offer mode). */
export function SendOfferDialog({
  open,
  onOpenChange,
  creatorId,
  creatorName,
  rate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorId: string;
  creatorName: string;
  rate?: OfferRate | null;
}) {
  const [sent, setSent] = useState(false);
  const change = (next: boolean) => {
    if (!next) setSent(false);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent
        title={copy.title(creatorName)}
        className="max-h-[90dvh] max-w-xl overflow-y-auto"
      >
        {sent ? (
          <OfferSent creatorName={creatorName} onDone={() => change(false)} />
        ) : (
          <>
            <p className="mt-1 mb-4 text-[13px] text-muted-foreground">{copy.subtitle}</p>
            {/* Mounted only while open, so each opening starts from a fresh form. */}
            {open ? (
              <SendOfferForm
                creatorId={creatorId}
                rate={rate}
                onSent={() => setSent(true)}
                onCancel={() => change(false)}
              />
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
