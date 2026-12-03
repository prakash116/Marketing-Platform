"use client";

import { MediaPurpose } from "@aurevia/shared";
import { BadgeCheck, Clock, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorMe, useRequestVerification } from "@/lib/api/creator";
import { useImageUpload } from "@/lib/api/media";

import { verificationCopy } from "./copy";

export default function VerificationPage() {
  const { data: me, isLoading } = useCreatorMe();
  const requestVerification = useRequestVerification();
  const upload = useImageUpload();
  const [screenshotIds, setScreenshotIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  if (isLoading || !me) {
    return (
      <div className="mx-auto max-w-xl">
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const status = me.verificationStatus;

  if (status === "VERIFIED") {
    return (
      <div className="mx-auto max-w-xl">
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <BadgeCheck className="size-10 text-primary" aria-hidden="true" />
            <p className="text-[16px] font-semibold text-foreground">
              {verificationCopy.verified.heading}
            </p>
            <p className="text-[13px] text-muted-foreground">{verificationCopy.verified.body}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="mx-auto max-w-xl">
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <Clock className="size-10 text-muted-foreground" aria-hidden="true" />
            <p className="text-[16px] font-semibold text-foreground">
              {verificationCopy.pending.heading}
            </p>
            <p className="text-[13px] text-muted-foreground">{verificationCopy.pending.body}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    upload.mutate(
      { file, purpose: MediaPurpose.VERIFICATION },
      {
        onSuccess: (media) => setScreenshotIds((current) => [...current, media.id]),
        onError: () => toast.error("Upload failed. Please try again."),
      },
    );
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="font-display text-[20px] font-bold text-foreground">
        {verificationCopy.title}
      </h1>

      {status === "REJECTED" && me.verification?.reviewReason ? (
        <Card className="border-destructive-border bg-destructive-soft">
          <CardContent className="flex gap-3 p-4">
            <ShieldAlert
              className="mt-0.5 size-4.5 shrink-0 text-destructive-soft-foreground"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-destructive-soft-foreground">
                {verificationCopy.rejected.heading}
              </p>
              <p className="mt-0.5 text-[13px] text-destructive-soft-foreground/80">
                {verificationCopy.rejected.reasonLabel}: {me.verification.reviewReason}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <p className="text-[13px] text-muted-foreground">{verificationCopy.form.body}</p>

      <div>
        <FieldLabel>{verificationCopy.form.screenshots}</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {screenshotIds.map((id) => (
            <span
              key={id}
              className="flex h-10 items-center gap-2 rounded-lg border border-border bg-muted px-3 text-[13px] text-foreground"
            >
              Screenshot
              <button
                type="button"
                aria-label="Remove"
                onClick={() => setScreenshotIds((current) => current.filter((x) => x !== id))}
              >
                <Trash2 className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </button>
            </span>
          ))}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => onPickFile(event.target.files?.[0])}
          />
          {screenshotIds.length < 3 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={upload.isPending}
              onClick={() => fileInput.current?.click()}
            >
              <Plus aria-hidden="true" />
              {upload.isPending
                ? verificationCopy.form.uploading
                : verificationCopy.form.addScreenshot}
            </Button>
          ) : null}
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="note">{verificationCopy.form.note}</FieldLabel>
        <Textarea
          id="note"
          placeholder={verificationCopy.form.notePlaceholder}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      <Button
        size="lg"
        disabled={screenshotIds.length === 0}
        loading={requestVerification.isPending}
        onClick={() => {
          requestVerification.mutate(
            { screenshotMediaIds: screenshotIds, note: note || null },
            {
              onSuccess: () => toast.success("Submitted for review."),
              onError: () => toast.error("Couldn't submit. Please try again."),
            },
          );
        }}
      >
        {status === "REJECTED" ? verificationCopy.rejected.tryAgain : verificationCopy.form.submit}
      </Button>
    </div>
  );
}
