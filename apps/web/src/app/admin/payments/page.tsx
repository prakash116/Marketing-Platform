"use client";

import { formatINR } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FieldLabel, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePendingPayments, useRejectPayment, useVerifyPayment } from "@/lib/api/payments";

import { adminPaymentsCopy } from "../copy";

export default function AdminPaymentsPage() {
  const { data, isLoading } = usePendingPayments();
  const verify = useVerifyPayment();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {adminPaymentsCopy.title}
      </h1>

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : data && data.data.length > 0 ? (
        <div className="flex flex-col gap-2">
          {data.data.map((payment) => (
            <Card key={payment.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-foreground">
                    {formatINR(payment.totalPaise)}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {adminPaymentsCopy.utrLabel(payment.utr)}
                    {payment.screenshotMediaId ? ` ${adminPaymentsCopy.hasScreenshot}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <RejectDialog paymentId={payment.id} />
                  <Button
                    size="sm"
                    loading={verify.isPending}
                    onClick={() => {
                      verify.mutate(payment.id, {
                        onSuccess: () => {
                          toast.success(adminPaymentsCopy.verifySuccess);
                        },
                        onError: () => {
                          toast.error(adminPaymentsCopy.verifyError);
                        },
                      });
                    }}
                  >
                    {adminPaymentsCopy.verify}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{adminPaymentsCopy.empty}</p>
      )}
    </div>
  );
}

function RejectDialog({ paymentId }: { paymentId: string }) {
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const reject = useRejectPayment();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          {adminPaymentsCopy.reject}
        </Button>
      </DialogTrigger>
      <DialogContent title={adminPaymentsCopy.rejectTitle}>
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <FieldLabel htmlFor="reason">{adminPaymentsCopy.rejectReasonLabel}</FieldLabel>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
            />
          </div>
          <Button
            loading={reject.isPending}
            disabled={reason.trim().length === 0}
            onClick={() => {
              reject.mutate(
                { paymentId, reason: reason.trim() },
                {
                  onSuccess: () => {
                    toast.success(adminPaymentsCopy.rejectSuccess);
                    setOpen(false);
                  },
                  onError: () => {
                    toast.error(adminPaymentsCopy.rejectError);
                  },
                },
              );
            }}
          >
            {adminPaymentsCopy.rejectConfirm}
          </Button>
          <DialogClose asChild>
            <Button variant="ghost">{adminPaymentsCopy.cancel}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
