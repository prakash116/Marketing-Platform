"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { businessOnboardingCopy as copy } from "@/components/business-onboarding/copy";
import { StepAbout } from "@/components/business-onboarding/step-about";
import { StepBilling } from "@/components/business-onboarding/step-billing";
import { StepBranding } from "@/components/business-onboarding/step-branding";
import { StepDone } from "@/components/business-onboarding/step-done";
import { StepIdentity } from "@/components/business-onboarding/step-identity";
import { WizardShell, type WizardStep } from "@/components/onboarding/wizard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessProfile, useSetBusinessOnboardingStep } from "@/lib/api/business-profile";

const STEPS: WizardStep[] = [
  { key: "identity", label: copy.steps.identity },
  { key: "branding", label: copy.steps.branding },
  { key: "about", label: copy.steps.about },
  { key: "billing", label: copy.steps.billing },
  { key: "done", label: copy.steps.done },
];
const DONE = STEPS.length - 1;

/**
 * 5-step, resumable: each finished step saves `onboardingStep` server-side, so a reload or a
 * later visit reopens where the owner stopped. Finishing billing (or "later") sets step 5,
 * which marks onboarding complete and makes the profile ACTIVE.
 */
export default function BusinessOnboardingPage() {
  const router = useRouter();
  const { data: profile, isLoading } = useBusinessProfile();
  const setStepMutation = useSetBusinessOnboardingStep();
  const [step, setStep] = useState(0);
  // Set once the owner finishes here, so the Done screen shows instead of the redirect below.
  const [finishedHere, setFinishedHere] = useState(false);
  // "Adjust state when a prop changes" (see app/creator/onboarding/page.tsx): resume once per profile.
  const [initializedForId, setInitializedForId] = useState<string | null>(null);
  if (profile && profile.id !== initializedForId) {
    setInitializedForId(profile.id);
    setStep(Math.min(profile.onboardingStep, DONE - 1));
  }

  useEffect(() => {
    if (profile?.onboardingCompleted && !finishedHere) router.replace("/business");
  }, [profile, finishedHere, router]);

  const advance = (next: number) => {
    if (next >= DONE) {
      setStepMutation.mutate(
        { step: DONE + 1 },
        {
          onSuccess: () => {
            setFinishedHere(true);
            setStep(DONE);
          },
        },
      );
      return;
    }
    setStepMutation.mutate({ step: next });
    setStep(next);
  };

  if (
    isLoading ||
    !profile ||
    initializedForId !== profile.id ||
    (profile.onboardingCompleted && !finishedHere)
  ) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <WizardShell
      steps={STEPS}
      current={step}
      title={copy.title}
      onJump={(index) => {
        if (step !== DONE) setStep(index);
      }}
    >
      {step === 0 ? (
        <StepIdentity profile={profile} onDone={() => advance(1)} />
      ) : step === 1 ? (
        <StepBranding profile={profile} onDone={() => advance(2)} />
      ) : step === 2 ? (
        <StepAbout profile={profile} onDone={() => advance(3)} />
      ) : step === 3 ? (
        <StepBilling
          profile={profile}
          finishing={setStepMutation.isPending}
          onDone={() => advance(DONE)}
        />
      ) : (
        <StepDone slug={profile.slug} />
      )}
    </WizardShell>
  );
}
