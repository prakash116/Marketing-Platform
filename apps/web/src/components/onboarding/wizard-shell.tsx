"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { onboardingCopy } from "./copy";

import type { ReactNode } from "react";

export interface WizardStep {
  key: string;
  label: string;
}

export function WizardShell({
  steps,
  current,
  onJump,
  title = onboardingCopy.title,
  children,
}: {
  steps: WizardStep[];
  /** Defaults to the creator wizard title. */
  title?: string;
  current: number;
  onJump: (index: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {onboardingCopy.stepLabel(current + 1, steps.length)}
        </p>
      </div>

      <ol className="flex items-center gap-1.5">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li key={step.key} className="flex-1">
              <button
                type="button"
                disabled={index > current}
                onClick={() => {
                  onJump(index);
                }}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex h-1.5 w-full items-center rounded-full transition-colors duration-200",
                  done || active ? "bg-primary" : "bg-muted",
                  index <= current && "cursor-pointer",
                )}
              >
                <span className="sr-only">
                  {step.label} {done ? "— done" : active ? "— current" : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="hidden items-center gap-4 text-[12px] text-muted-foreground sm:flex">
        {steps.map((step, index) => (
          <span
            key={step.key}
            className={cn(
              "flex items-center gap-1",
              index === current && "font-semibold text-foreground",
            )}
          >
            {index < current ? (
              <Check className="size-3.5 text-primary" aria-hidden="true" />
            ) : null}
            {step.label}
          </span>
        ))}
      </div>

      {children}
    </div>
  );
}
