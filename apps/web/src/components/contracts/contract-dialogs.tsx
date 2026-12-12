"use client";

import { JOB_LIMITS } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useContractAction, type ContractAction } from "@/lib/api/contracts";

import { contractDetailCopy as copy } from "./copy";

export type ContractDialogKind = "approve" | "request-revision" | "cancel" | "dispute";

const MIN = { "request-revision": 5, dispute: 10 } as const;

/**
 * Confirm / collect input for one business action on a contract. Approve and cancel are plain
 * confirms; a revision request needs feedback and a dispute needs a reason (both validated
 * here with the API's minimum lengths).
 */
export function ContractActionDialog({
  contractId,
  kind,
  onClose,
}: {
  contractId: string;
  kind: ContractDialogKind;
  onClose: () => void;
}) {
  const act = useContractAction(contractId);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const needsText = kind === "request-revision" || kind === "dispute";
  const tooShort = needsText && text.trim().length < MIN[kind];

  const title = {
    approve: copy.approveTitle,
    "request-revision": copy.revisionTitle,
    cancel: copy.cancelTitle,
    dispute: copy.disputeTitle,
  }[kind];
  const body = {
    approve: copy.approveBody,
    "request-revision": copy.revisionBody,
    cancel: copy.cancelBody,
    dispute: copy.disputeBody,
  }[kind];
  const confirmLabel = {
    approve: copy.approve,
    "request-revision": copy.sendRevision,
    cancel: copy.cancel,
    dispute: copy.sendDispute,
  }[kind];

  const submit = () => {
    setTried(true);
    if (tooShort) return;
    const input: ContractAction =
      kind === "request-revision"
        ? { action: kind, feedback: text.trim() }
        : kind === "dispute"
          ? { action: kind, reason: text.trim(), mediaIds: [] }
          : { action: kind };
    act.mutate(input, {
      onSuccess: () => {
        toast.success(copy.done[kind]);
        onClose();
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={title}>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className="mt-2 text-[14px] text-text-secondary">{body}</p>
          {needsText ? (
            <div className="mt-4 flex flex-col gap-1.5">
              <FieldLabel htmlFor="contract-action-text">
                {kind === "dispute" ? copy.disputeLabel : copy.revisionLabel}
              </FieldLabel>
              <Textarea
                id="contract-action-text"
                rows={4}
                maxLength={kind === "dispute" ? 1000 : JOB_LIMITS.messageMax}
                placeholder={
                  kind === "dispute" ? copy.disputePlaceholder : copy.revisionPlaceholder
                }
                value={text}
                aria-invalid={tried && tooShort ? true : undefined}
                aria-describedby={tried && tooShort ? "contract-action-text-error" : undefined}
                onChange={(e) => setText(e.target.value)}
              />
              {tried && tooShort ? (
                <FieldError id="contract-action-text-error">
                  {kind === "dispute" ? copy.disputeShort : copy.revisionShort}
                </FieldError>
              ) : null}
            </div>
          ) : null}
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {kind === "cancel" || kind === "dispute" ? copy.keep : copy.close}
            </Button>
            <Button
              type="submit"
              variant={kind === "cancel" || kind === "dispute" ? "destructive" : "primary"}
              loading={act.isPending}
            >
              {confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
