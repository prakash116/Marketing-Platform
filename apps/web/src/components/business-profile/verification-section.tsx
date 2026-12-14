"use client";

import {
  ALLOWED_IMAGE_TYPES,
  BUSINESS_VERIFICATION_LIMITS,
  MediaPurpose,
  formatISTDate,
} from "@aurevia/shared";
import { BadgeCheck, Clock, Plus, ShieldAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessVerification, useSubmitBusinessVerification } from "@/lib/api/business-profile";
import { useImageUpload } from "@/lib/api/media";
import { localPreviewUrl } from "@/lib/local-preview";

import { profileEditorCopy as copy } from "./copy";
import { SectionCard } from "./section-card";

import type { ReactNode } from "react";

export function VerificationSection() {
  const { data, isLoading } = useBusinessVerification();

  return (
    <SectionCard
      id="verification"
      title={copy.sections.verification.title}
      description={copy.sections.verification.description}
    >
      {isLoading || !data ? (
        <Skeleton className="h-32 rounded-xl" />
      ) : data.status === "VERIFIED" ? (
        <Notice
          icon={<BadgeCheck className="size-5 text-success" aria-hidden="true" />}
          title={copy.verification.verifiedTitle}
          body={copy.verification.verifiedBody}
        />
      ) : data.status === "PENDING" ? (
        <Notice
          icon={<Clock className="size-5 text-warning" aria-hidden="true" />}
          title={copy.verification.pendingTitle}
          body={copy.verification.pendingBody(
            data.submittedAt ? formatISTDate(data.submittedAt) : "",
          )}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {data.status === "REJECTED" ? (
            <div className="flex gap-3 rounded-xl border border-destructive-border bg-destructive-soft p-3.5">
              <ShieldAlert
                className="mt-0.5 size-4.5 shrink-0 text-destructive-soft-foreground"
                aria-hidden="true"
              />
              <div className="text-[13px] text-destructive-soft-foreground">
                <p className="font-semibold">{copy.verification.rejectedTitle}</p>
                {data.reason ? (
                  <p className="mt-0.5">
                    {copy.verification.reason}: {data.reason}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
          <ProofForm resubmit={data.status === "REJECTED"} />
        </div>
      )}
    </SectionCard>
  );
}

function Notice({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-xl bg-muted p-4">
      {icon}
      <div>
        <p className="text-[14px] font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

interface Proof {
  id: string;
  /** Local object URL: VERIFICATION media is private, the API never returns a URL for it. */
  preview: string;
}

function ProofForm({ resubmit }: { resubmit: boolean }) {
  const upload = useImageUpload();
  const submit = useSubmitBusinessVerification();
  const input = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const max = BUSINESS_VERIFICATION_LIMITS.proofMax;

  // Local previews still alive; all freed when the form unmounts (e.g. after submitting).
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const live = previews.current;
    return () => {
      for (const url of live) URL.revokeObjectURL(url);
      live.clear();
    };
  }, []);

  const remove = (proof: Proof) => {
    URL.revokeObjectURL(proof.preview);
    previews.current.delete(proof.preview);
    setProofs((list) => list.filter((p) => p.id !== proof.id));
    addButton.current?.focus();
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!proofs.length) {
          setError(copy.verification.needProof);
          addButton.current?.focus();
          return;
        }
        submit.mutate(
          { proofMediaIds: proofs.map((p) => p.id), note: note.trim() || null },
          {
            onSuccess: () => toast.success(copy.verification.submitted),
            onError: () => toast.error(copy.verification.submitError),
          },
        );
      }}
    >
      <p className="text-[13px] text-text-secondary">{copy.verification.intro}</p>

      <fieldset>
        <legend className="mb-2 flex w-full items-baseline justify-between text-[13px] font-semibold text-foreground">
          {copy.verification.proofs}
          <span className="text-[12px] font-normal text-muted-foreground">
            {copy.verification.proofCount(proofs.length, max)}
          </span>
        </legend>
        <ul className="flex flex-wrap gap-3">
          {proofs.map((proof, i) => (
            <li
              key={proof.id}
              className="relative size-24 overflow-hidden rounded-xl border border-border"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img
                src={proof.preview}
                alt={copy.verification.proofAlt(i + 1)}
                className="size-full object-cover"
              />
              <button
                type="button"
                aria-label={copy.verification.removeProof(i + 1)}
                onClick={() => remove(proof)}
                className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-foreground/70 text-background outline-none hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
          {proofs.length < max ? (
            <li>
              <input
                ref={input}
                id="verification-proof"
                type="file"
                accept={ALLOWED_IMAGE_TYPES.join(",")}
                className="hidden"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
                    toast.error(copy.verification.wrongType);
                    return;
                  }
                  upload.mutate(
                    { file, purpose: MediaPurpose.VERIFICATION },
                    {
                      onSuccess: (media) => {
                        const preview = localPreviewUrl(file);
                        previews.current.add(preview);
                        setError(null);
                        setProofs((list) => [...list, { id: media.id, preview }]);
                      },
                      onError: () => toast.error(copy.verification.uploadError),
                    },
                  );
                }}
              />
              <Button
                ref={addButton}
                type="button"
                variant="secondary"
                className="size-24 flex-col gap-1 rounded-xl border-dashed text-[12px]"
                loading={upload.isPending}
                aria-describedby={error ? "proof-error" : undefined}
                onClick={() => input.current?.click()}
              >
                {upload.isPending ? null : <Plus aria-hidden="true" />}
                {upload.isPending ? copy.verification.uploading : copy.verification.addProof}
              </Button>
            </li>
          ) : null}
        </ul>
        {error ? <FieldError id="proof-error">{error}</FieldError> : null}
      </fieldset>

      <div>
        <FieldLabel htmlFor="verification-note">{copy.verification.note}</FieldLabel>
        <Textarea
          id="verification-note"
          rows={3}
          value={note}
          maxLength={BUSINESS_VERIFICATION_LIMITS.noteMax}
          placeholder={copy.verification.notePlaceholder}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={submit.isPending} disabled={upload.isPending}>
          {resubmit ? copy.verification.resubmit : copy.verification.submit}
        </Button>
      </div>
    </form>
  );
}
