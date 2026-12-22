"use client";

import { formatIndianMobile, OTP_RESEND_SECONDS } from "@aurevia/shared";
import { useMutation } from "@tanstack/react-query";
import { Loader2, MessageCircle } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { FieldError } from "@/components/ui/input";
import { isProd } from "@/config/env";
import { sendOtp, verifyOtp } from "@/lib/auth/session";

import { StepHeading } from "./auth-parts";
import { OTP_LENGTH, OtpInput, type OtpStatus } from "./otp-input";
import { SUCCESS_HOLD_MS } from "./phone-step";
import { StatusButton } from "./status-button";

import type { VerifyOtpResponse } from "@aurevia/shared";

const RESEND_AFTER_S = OTP_RESEND_SECONDS;
/** Matches `OTP_STATIC_CODE`'s default in `.env.example` — shown only outside production, where
 *  `OTP_PROVIDER=static` means this really is the one code that works. */
const DEMO_OTP_HINT = "123456";

const subscribeNoop = () => () => {};
// WebOTP (Android Chrome) can read the code from the SMS automatically.
const hasWebOtp = () => "OTPCredential" in window;

export interface CodeStepProps {
  /** Bare 10-digit number (no +91) — display formatting happens here. */
  phone: string;
  onChangeNumber: () => void;
  onVerified: (result: VerifyOtpResponse) => void;
}

export function CodeStep({ phone, onChangeNumber, onVerified }: CodeStepProps) {
  const [code, setCode] = useState("");
  const [otpStatus, setOtpStatus] = useState<OtpStatus>("idle");
  const [errorCount, setErrorCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_S);
  const webOtp = useSyncExternalStore(subscribeNoop, hasWebOtp, () => false);
  const fullPhone = `+91${phone}`;

  const verify = useMutation({
    mutationFn: (value: string) => verifyOtp(fullPhone, value),
    onSuccess: (result) => {
      setOtpStatus("success");
      setTimeout(() => {
        onVerified(result);
      }, SUCCESS_HOLD_MS + 200);
    },
    onError: () => {
      setOtpStatus("error");
      setErrorCount((count) => count + 1);
    },
  });

  const resend = useMutation({
    mutationFn: () => sendOtp(fullPhone),
    onSuccess: () => {
      setSecondsLeft(RESEND_AFTER_S);
      setCode("");
      setOtpStatus("idle");
    },
  });

  const submit = (value: string) => {
    if (value.length === OTP_LENGTH && !verify.isPending && otpStatus !== "success") {
      verify.mutate(value);
    }
  };

  const onCodeChange = (value: string) => {
    setCode(value);
    if (otpStatus === "error") setOtpStatus("idle");
    // Auto-submit at 6 digits; no tap on Verify needed.
    submit(value);
  };

  // Resend countdown.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [secondsLeft]);

  // Read the code from the SMS where the browser supports it.
  useEffect(() => {
    if (!webOtp) return;
    const abort = new AbortController();
    (
      navigator.credentials.get({
        otp: { transport: ["sms"] },
        signal: abort.signal,
      } as CredentialRequestOptions) as Promise<(Credential & { code?: string }) | null>
    )
      .then((credential) => {
        if (credential?.code) onCodeChange(credential.code.slice(0, OTP_LENGTH));
      })
      .catch(() => {});
    return () => {
      abort.abort();
    };
    // onCodeChange reads fresh state on every render; re-arming per render is not wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webOtp]);

  const sentTo = `+91 ${formatIndianMobile(phone)}`;
  const verified = otpStatus === "success";

  return (
    <div>
      <span
        aria-hidden="true"
        className="relative mb-5 flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-teal-500 text-white shadow-[0_16px_30px_-16px_rgb(16_185_129/0.8)]"
      >
        <MessageCircle className="size-6" />
        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-coral-500 text-[9px] font-bold ring-2 ring-card">
          1
        </span>
      </span>
      <StepHeading title={`Enter the ${OTP_LENGTH}-digit code`}>
        Sent by SMS to <span className="font-medium text-text-secondary">{sentTo}</span>
        <button
          type="button"
          onClick={onChangeNumber}
          disabled={verified}
          className="mt-0.5 block cursor-pointer text-[13px] font-semibold text-primary hover:underline"
        >
          Change number
        </button>
      </StepHeading>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit(code);
        }}
      >
        <OtpInput
          value={code}
          onChange={onCodeChange}
          status={otpStatus}
          disabled={verified || verify.isPending}
          errorCount={errorCount}
        />

        <div
          className="mt-4 min-h-5 space-y-2 text-[13px] text-muted-foreground"
          aria-live="polite"
        >
          {otpStatus === "error" ? (
            <FieldError className="mt-0">{verify.error?.message}</FieldError>
          ) : webOtp && !verified ? (
            <p className="flex items-center gap-2">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Reading code from SMS…
            </p>
          ) : null}
          {!verified ? (
            secondsLeft > 0 ? (
              <p>
                Didn&apos;t get it? Resend in{" "}
                <span className="tabular-nums">0:{String(secondsLeft).padStart(2, "0")}</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  resend.mutate();
                }}
                disabled={resend.isPending}
                className="animate-fade-up cursor-pointer font-semibold text-primary hover:underline"
              >
                {resend.isPending ? "Sending…" : "Resend code"}
              </button>
            )
          ) : null}
        </div>

        <StatusButton
          type="submit"
          className="mt-8"
          arrow={false}
          status={verified ? "success" : verify.isPending ? "loading" : "idle"}
          loadingLabel="Verifying…"
          successLabel="Verified"
          disabled={code.length < OTP_LENGTH}
        >
          Verify
        </StatusButton>

        {isProd ? null : (
          <p className="mt-3 text-center text-[12px] text-muted-foreground">
            Demo code:{" "}
            <span className="font-mono font-semibold text-foreground">{DEMO_OTP_HINT}</span>
          </p>
        )}
      </form>
    </div>
  );
}
