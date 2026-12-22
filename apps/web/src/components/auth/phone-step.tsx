"use client";

import { isValidIndianMobile } from "@aurevia/shared";
import { useMutation } from "@tanstack/react-query";
import { Lock, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState, type SyntheticEvent } from "react";

import { sendOtp } from "@/lib/auth/session";

import { EmailLink, GoogleButton, OrDivider, StepHeading, StepProgress } from "./auth-parts";
import { PhoneInput } from "./phone-input";
import { StatusButton } from "./status-button";

import type { AuthVariant } from "./brand-panel";

/** How long the green "Code sent" state shows before the code screen. */
export const SUCCESS_HOLD_MS = 600;

export interface PhoneStepProps {
  mode: AuthVariant;
  initialPhone: string;
  onSent: (phone: string) => void;
}

export function PhoneStep({ mode, initialPhone, onSent }: PhoneStepProps) {
  const [phone, setPhone] = useState(initialPhone);
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const valid = isValidIndianMobile(phone);

  const send = useMutation({
    mutationFn: () => sendOtp(`+91${phone}`),
    onSuccess: () => {
      setSent(true);
      setTimeout(() => {
        onSent(phone);
      }, SUCCESS_HOLD_MS);
    },
  });

  const onSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setTouched(true);
    // Retry is allowed after a failure (e.g. resend cooldown); only block while in flight or done.
    if (valid && !send.isPending && !sent) send.mutate();
  };

  const isSignup = mode === "signup";

  return (
    <div>
      {/* Phone illustration: mobile only (the desktop has the brand panel). */}
      <div aria-hidden="true" className="relative mx-auto mb-8 size-24 lg:hidden">
        <span className="flex size-24 items-center justify-center rounded-[2rem] bg-linear-to-br from-accent-500 via-violet-500 to-coral-500 text-white shadow-[0_20px_40px_-20px_rgb(124_58_237/0.8)]">
          <Smartphone className="size-9" strokeWidth={1.75} />
        </span>
        <span className="absolute -top-1 -right-3 flex h-6 items-center gap-0.5 rounded-pill bg-success px-2 shadow-md">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-1 rounded-full bg-success-foreground" />
          ))}
        </span>
      </div>

      {isSignup ? <StepProgress step={1} /> : null}
      {isSignup ? (
        <StepHeading
          title="Create your free account"
          eyebrow={
            <>
              <ShieldCheck className="size-3.5" aria-hidden="true" /> Free forever plan
            </>
          }
        >
          No card needed. Takes 60 seconds.
        </StepHeading>
      ) : (
        <StepHeading
          title="Welcome back"
          eyebrow={
            <>
              <Lock className="size-3.5" aria-hidden="true" /> Secure OTP login
            </>
          }
        >
          Log in with your mobile number.
          <span className="max-lg:hidden"> We will send a code.</span>
        </StepHeading>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <PhoneInput
          value={phone}
          onChange={(digits) => {
            setPhone(digits);
            // A full number is checked right away; a partial one waits for blur.
            if (digits.length === 10) setTouched(true);
          }}
          onBlur={() => phone && setTouched(true)}
          showError={touched}
          // The phone field is the only input on this dedicated auth step, so focusing it is
          // the expected behaviour rather than a focus trap.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
        />

        <StatusButton
          type="submit"
          status={sent ? "success" : send.isPending ? "loading" : "idle"}
          loadingLabel="Sending code…"
          successLabel="Code sent"
          disabled={!valid}
        >
          {isSignup ? "Continue" : "Get OTP"}
        </StatusButton>
        {send.isError ? (
          <p role="alert" className="text-[13px] font-medium text-destructive">
            {send.error instanceof Error && send.error.message
              ? send.error.message
              : "Could not send the code. Please try again."}
          </p>
        ) : null}
      </form>

      <OrDivider />
      <GoogleButton />
      {isSignup ? null : <EmailLink />}

      {isSignup ? null : (
        <div className="mt-6 hidden items-start gap-3 rounded-2xl border border-emerald-200/70 bg-linear-to-br from-emerald-50 to-card p-3.5 lg:flex dark:border-emerald-500/20 dark:from-emerald-500/10">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <p className="text-[12.5px] leading-5 text-muted-foreground">
            <span className="block font-semibold text-foreground">
              Same number for login and sign-up.
            </span>
            New number? We create your free account after the code.
          </p>
        </div>
      )}

      {/* On desktop this link sits in the top bar. */}
      <p className="mt-8 text-center text-[13px] text-muted-foreground lg:hidden">
        {isSignup ? "Have an account? " : "New here? "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="font-semibold text-primary hover:underline"
        >
          {isSignup ? "Log in" : "Create free account"}
        </Link>
      </p>
    </div>
  );
}
