"use client";

import { submitPaymentSchema } from "@aurevia/shared";
import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useImageUpload } from "@/lib/api/media";
import { useSubmitPayment } from "@/lib/api/payments";
import { localPreviewUrl } from "@/lib/local-preview";

import { paymentPageCopy as copy } from "./copy";

const utrSchema = submitPaymentSchema.shape.utr;

/**
 * UTR + optional screenshot. The screenshot is uploaded as private VERIFICATION media, so the
 * API never hands back a public URL for it; the preview is a local object URL.
 */
export function PaymentProofForm({
  contractId,
  onSubmitted,
}: {
  contractId: string;
  onSubmitted?: () => void;
}) {
  const submit = useSubmitPayment(contractId);
  const upload = useImageUpload();
  const fileInput = useRef<HTMLInputElement>(null);
  const utrInput = useRef<HTMLInputElement>(null);
  const [utr, setUtr] = useState("");
  const [tried, setTried] = useState(false);
  const [shot, setShot] = useState<{ id: string; preview: string } | null>(null);

  // Free the local preview when it is replaced or the form unmounts.
  useEffect(() => {
    const preview = shot?.preview;
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [shot]);

  const utrValid = utrSchema.safeParse(utr).success;
  const showUtrError = tried && !utrValid;

  const addFile = (file: File) =>
    upload.mutate(
      { file, purpose: "VERIFICATION" },
      {
        onSuccess: (media) => setShot({ id: media.id, preview: localPreviewUrl(file) }),
        onError: () => toast.error(copy.uploadFailed),
      },
    );

  const onSubmit = () => {
    setTried(true);
    if (!utrValid) {
      utrInput.current?.focus();
      return;
    }
    submit.mutate(
      { utr: utr.trim(), screenshotMediaId: shot?.id },
      {
        onSuccess: () => {
          toast.success(copy.submitted);
          onSubmitted?.();
        },
        onError: (error) =>
          toast.error(
            error instanceof ApiError && error.status === 409 ? copy.utrUsed : copy.submitFailed,
          ),
      },
    );
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="payment-utr">{copy.utrLabel}</FieldLabel>
        <Input
          ref={utrInput}
          id="payment-utr"
          value={utr}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={30}
          placeholder={copy.utrPlaceholder}
          className="font-mono tracking-wide"
          onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))}
          aria-invalid={showUtrError || undefined}
          aria-describedby={showUtrError ? "payment-utr-error" : undefined}
        />
        {showUtrError ? <FieldError id="payment-utr-error">{copy.utrError}</FieldError> : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-foreground" id="payment-shot-label">
          {copy.screenshotLabel}
        </span>
        <p className="text-[12px] text-muted-foreground">{copy.screenshotHint}</p>
        <div className="mt-1 flex items-center gap-3">
          {shot ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img
                src={shot.preview}
                alt={copy.screenshotAlt}
                className="size-20 rounded-xl border border-border object-cover"
              />
              <button
                type="button"
                aria-label={copy.removeScreenshot}
                onClick={() => setShot(null)}
                className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-labelledby="payment-shot-label"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) addFile(file);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={upload.isPending}
            onClick={() => fileInput.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            {upload.isPending ? copy.uploading : shot ? copy.replaceScreenshot : copy.addScreenshot}
          </Button>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        loading={submit.isPending}
        disabled={upload.isPending}
        className="self-stretch sm:self-start"
      >
        {copy.submit}
      </Button>
    </form>
  );
}
