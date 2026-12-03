"use client";

import { UserRole } from "@aurevia/shared";
import { useMutation } from "@tanstack/react-query";
import { Check, Clapperboard, Loader2, Store, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { addRole } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

import { StepHeading, StepProgress } from "./auth-parts";
import { roleStep, type SelfAssignableRole } from "./copy";
import { SUCCESS_HOLD_MS } from "./phone-step";

const icons: Record<SelfAssignableRole, LucideIcon> = {
  [UserRole.CREATOR]: Clapperboard,
  [UserRole.BUSINESS]: Store,
};

/**
 * Step 2 for a brand-new phone number: the spec's 2-card Creator/Business
 * picker (replacing the old combined 3-way + details form). Tapping a card
 * calls `POST /auth/roles` directly — one call both adds and activates the
 * role — then hands off to the role-aware ready screen.
 */
export function RoleStep({ onDone }: { onDone: (role: SelfAssignableRole) => void }) {
  const [selected, setSelected] = useState<SelfAssignableRole | null>(null);

  const assign = useMutation({
    mutationFn: (role: SelfAssignableRole) => addRole(role),
    onSuccess: (_, role) => {
      setTimeout(() => {
        onDone(role);
      }, SUCCESS_HOLD_MS);
    },
  });

  return (
    <div>
      <StepProgress step={2} />
      <StepHeading title={roleStep.title}>{roleStep.subtitle}</StepHeading>

      <div role="radiogroup" aria-label={roleStep.title} className="grid grid-cols-2 gap-3">
        {roleStep.options.map((option) => {
          const Icon = icons[option.role];
          const isSelected = selected === option.role;
          const isBusy = isSelected && assign.isPending;
          const isDone = isSelected && assign.isSuccess;

          return (
            <button
              key={option.role}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={assign.isPending || assign.isSuccess}
              onClick={() => {
                setSelected(option.role);
                assign.mutate(option.role);
              }}
              className={cn(
                "relative flex flex-col items-start gap-2.5 rounded-xl border border-input bg-card p-4 text-left",
                "transition-[border-color,background-color] duration-150 hover:border-border-strong hover:bg-muted",
                "disabled:cursor-not-allowed",
                isSelected && "border-primary bg-primary-soft",
              )}
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary",
                  isSelected && "bg-primary text-primary-foreground",
                )}
              >
                {isBusy ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : isDone ? (
                  <Check className="size-5" aria-hidden="true" />
                ) : (
                  <Icon className="size-5" aria-hidden="true" />
                )}
              </span>
              <span className="text-[15px] font-semibold text-foreground">{option.title}</span>
              <span className="text-[12.5px] leading-5 text-muted-foreground">{option.hint}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 min-h-5 text-center text-[13px] text-muted-foreground" aria-live="polite">
        {assign.isPending ? roleStep.settingUp : assign.isSuccess ? roleStep.allSet : null}
      </p>
    </div>
  );
}
