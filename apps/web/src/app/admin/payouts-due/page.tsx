"use client";

import { formatINR } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FieldLabel, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkPayoutPaid, usePayoutsDue, type PayoutDueItem } from "@/lib/api/payments";

import { adminPayoutsDueCopy } from "../copy";

export default function AdminPayoutsDuePage() {
  const { data, isLoading } = usePayoutsDue();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {adminPayoutsDueCopy.title}
      </h1>

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : data && data.data.length > 0 ? (
        <div className="flex flex-col gap-2">
          {data.data.map((item) => (
            <PayoutRow key={item.contractId} item={item} />
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{adminPayoutsDueCopy.empty}</p>
      )}
    </div>
  );
}

function PayoutRow({ item }: { item: PayoutDueItem }) {
  const [open, setOpen] = useState(false);
  const [utr, setUtr] = useState("");
  const markPaid = useMarkPayoutPaid();

  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-foreground">{item.jobTitle}</p>
          <p className="truncate text-[12px] text-muted-foreground">
            {item.creatorName} · {item.businessName}
          </p>
          <dl className="mt-1 flex gap-3 text-[12px] text-muted-foreground">
            <span>
              {adminPayoutsDueCopy.gross} {formatINR(item.breakdown.grossPaise)}
            </span>
            <span>
              {adminPayoutsDueCopy.commission} {formatINR(item.breakdown.commissionPaise)}
            </span>
            <span>
              {adminPayoutsDueCopy.tds} {formatINR(item.breakdown.tdsPaise)}
            </span>
          </dl>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[15px] font-bold text-foreground">
            {formatINR(item.breakdown.netPaise)}
          </p>
          <p className="text-[11px] text-muted-foreground">{adminPayoutsDueCopy.net}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">{adminPayoutsDueCopy.markPaid}</Button>
          </DialogTrigger>
          <DialogContent title={adminPayoutsDueCopy.markPaidTitle}>
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <FieldLabel htmlFor="utr">{adminPayoutsDueCopy.utrLabel}</FieldLabel>
                <Input
                  id="utr"
                  value={utr}
                  onChange={(e) => {
                    setUtr(e.target.value);
                  }}
                />
              </div>
              <Button
                loading={markPaid.isPending}
                disabled={utr.trim().length < 6}
                onClick={() => {
                  markPaid.mutate(
                    { contractId: item.contractId, utr: utr.trim() },
                    {
                      onSuccess: () => {
                        toast.success(adminPayoutsDueCopy.success);
                        setOpen(false);
                      },
                      onError: () => {
                        toast.error(adminPayoutsDueCopy.error);
                      },
                    },
                  );
                }}
              >
                {adminPayoutsDueCopy.confirm}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
