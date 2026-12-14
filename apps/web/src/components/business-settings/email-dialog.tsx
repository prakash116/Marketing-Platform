"use client";

import { requestEmailChangeSchema } from "@aurevia/shared";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { OtpInput, type OtpStatus } from "@/components/auth/otp-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { useRequestEmailChange, useVerifyEmailChange } from "@/lib/api/account";
import { ApiError } from "@/lib/api/client";

import { businessSettingsCopy } from "./copy";

const copy = businessSettingsCopy.email;

function errorText(error: unknown): string {
  if (error instanceof ApiError) {
    const left = (error.details as { attemptsLeft?: number } | undefined)?.attemptsLeft;
    if (error.code === "EMAIL_CODE_INVALID" && typeof left === "number") {
      return copy.attemptsLeft(left);
    }
    const known = error.code ? copy.errors[error.code] : undefined;
    if (known) return known;
  }
  return copy.errorFallback;
}

/**
 * Add or change the email in two steps: send a code to the new address, then type it back.
 * The email is only saved once verified.
 */
export function EmailDialog({
  open,
  onOpenChange,
  current,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={current ? copy.titleChange : copy.titleAdd}>
        {/* Remount on every open so a half-finished attempt never lingers. */}
        {open ? <EmailSteps onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EmailSteps({ onDone }: { onDone: () => void }) {
  const id = useId();
  const request = useRequestEmailChange();
  const verify = useVerifyEmailChange();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [status, setStatus] = useState<OtpStatus>("idle");
  const [errorCount, setErrorCount] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!sentTo) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sentTo]);
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const send = (address: string) => {
    const parsed = requestEmailChangeSchema.safeParse({ email: address });
    if (!parsed.success) {
      setEmailError(copy.invalidEmail);
      return;
    }
    setEmailError(null);
    request.mutate(parsed.data.email, {
      onSuccess: (response) => {
        setSentTo(response.data.email);
        setResendAt(Date.now() + response.data.resendInSeconds * 1000);
        setNow(Date.now());
        setCode("");
        setCodeError(null);
        setStatus("idle");
      },
      onError: (error) => {
        if (sentTo) setCodeError(errorText(error));
        else setEmailError(errorText(error));
      },
    });
  };

  const submitCode = (value: string) => {
    verify.mutate(value, {
      onSuccess: () => {
        setStatus("success");
        toast.success(copy.saved);
        onDone();
      },
      onError: (error) => {
        setStatus("error");
        setErrorCount((n) => n + 1);
        setCodeError(errorText(error));
      },
    });
  };

  if (!sentTo) {
    return (
      <form
        noValidate
        className="mt-4 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          send(email);
        }}
      >
        <div>
          <FieldLabel htmlFor={`${id}-email`}>{copy.emailLabel}</FieldLabel>
          <Input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            maxLength={254}
            placeholder={copy.emailPlaceholder}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${id}-email-error` : undefined}
          />
          {emailError ? <FieldError id={`${id}-email-error`}>{emailError}</FieldError> : null}
        </div>
        <Button type="submit" loading={request.isPending} className="self-end">
          {copy.sendCode}
        </Button>
      </form>
    );
  }

  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === 6) submitCode(code);
      }}
    >
      <p className="text-[14px] text-text-secondary">{copy.codeSent(sentTo)}</p>
      <div role="group" aria-label={copy.codeLabel}>
        <OtpInput
          value={code}
          status={status}
          errorCount={errorCount}
          disabled={verify.isPending}
          onChange={(next) => {
            setCode(next);
            if (status === "error") setStatus("idle");
            if (next.length === 6 && !verify.isPending) submitCode(next);
          }}
        />
      </div>
      {codeError ? (
        <p role="alert" className="text-[13px] text-destructive">
          {codeError}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={resendIn > 0 || request.isPending}
            onClick={() => send(sentTo)}
          >
            {resendIn > 0 ? copy.resendIn(resendIn) : copy.resend}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSentTo(null);
              setCodeError(null);
            }}
          >
            {copy.useAnother}
          </Button>
        </div>
        <Button type="submit" loading={verify.isPending} disabled={code.length !== 6}>
          {copy.verify}
        </Button>
      </div>
    </form>
  );
}
