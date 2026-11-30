"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { onboardingCopy } from "@/components/onboarding/copy";
import { StepBasics } from "@/components/onboarding/step-basics";
import { StepNiche } from "@/components/onboarding/step-niche";
import { StepPayout } from "@/components/onboarding/step-payout";
import { StepPlatforms } from "@/components/onboarding/step-platforms";
import { StepRates } from "@/components/onboarding/step-rates";
import { StepUsername } from "@/components/onboarding/step-username";
import { WizardShell, type WizardStep } from "@/components/onboarding/wizard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorMe, useSetOnboardingStep } from "@/lib/api/creator";

const STEPS: WizardStep[] = [
  { key: "basics", label: onboardingCopy.steps.basics },
  { key: "username", label: onboardingCopy.steps.username },
  { key: "platforms", label: onboardingCopy.steps.platforms },
  { key: "niche", label: onboardingCopy.steps.niche },
  { key: "rates", label: onboardingCopy.steps.rates },
  { key: "payout", label: onboardingCopy.steps.payout },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: me, isLoading } = useCreatorMe();
  const setOnboardingStep = useSetOnboardingStep();
  const [step, setStep] = useState(0);
  // Which `me.id` `step` was last derived from. Comparing (and correcting) this during render —
  // not a ref, not an effect — is React's own sanctioned "adjust state when a prop changes"
  // pattern: https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [initializedForId, setInitializedForId] = useState<string | null>(null);
  if (me && me.id !== initializedForId) {
    setInitializedForId(me.id);
    if (me.status !== "ACTIVE") setStep(Math.min(me.onboardingStep, STEPS.length - 1));
  }

  // Navigation is a real side effect, so it stays in an effect.
  useEffect(() => {
    if (me?.status === "ACTIVE") router.replace("/creator");
  }, [me, router]);

  const advance = (next: number) => {
    setOnboardingStep.mutate({ step: next });
    if (next >= STEPS.length) {
      router.push("/creator");
      return;
    }
    setStep(next);
  };

  if (isLoading || !me || me.status === "ACTIVE" || initializedForId !== me.id) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <WizardShell steps={STEPS} current={step} onJump={setStep}>
      {step === 0 ? (
        <StepBasics me={me} onDone={() => advance(1)} />
      ) : step === 1 ? (
        <StepUsername me={me} onDone={() => advance(2)} />
      ) : step === 2 ? (
        <StepPlatforms me={me} onDone={() => advance(3)} />
      ) : step === 3 ? (
        <StepNiche me={me} onDone={() => advance(4)} />
      ) : step === 4 ? (
        <StepRates me={me} onDone={() => advance(5)} />
      ) : (
        <StepPayout me={me} onDone={() => advance(6)} />
      )}
    </WizardShell>
  );
}
