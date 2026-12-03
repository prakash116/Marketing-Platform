"use client";

import { usernameSchema } from "@aurevia/shared";
import { Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { useSetUsername, useUsernameAvailability } from "@/lib/api/creator";
import { cn } from "@/lib/utils";

import { onboardingCopy } from "./copy";

import type { CreatorMe } from "@aurevia/shared";

export function StepUsername({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const [value, setValue] = useState(me.username ?? "");
  const [debounced, setDebounced] = useState(value);
  const setUsername = useSetUsername();

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 350);
    return () => clearTimeout(timer);
  }, [value]);

  const parsed = usernameSchema.safeParse(debounced);
  const sameAsCurrent = me.username !== null && debounced === me.username;
  const { data: availability, isFetching } = useUsernameAvailability(
    debounced,
    parsed.success && !sameAsCurrent,
  );

  const formatError = !usernameSchema.safeParse(value).success && value.length > 0;
  const available = sameAsCurrent || (parsed.success && availability?.available);
  const canSubmit = parsed.success && (sameAsCurrent || available) && !isFetching;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (sameAsCurrent) {
          onDone();
          return;
        }
        if (!canSubmit) return;
        setUsername.mutate(
          { username: value },
          {
            onSuccess: onDone,
            onError: () => toast.error("That username couldn't be saved. Try another."),
          },
        );
      }}
      className="flex flex-col gap-5"
    >
      <div>
        <FieldLabel htmlFor="username">{onboardingCopy.username.label}</FieldLabel>
        <div className="relative">
          <Input
            id="username"
            value={value}
            onChange={(event) => setValue(event.target.value.toLowerCase())}
            placeholder="yourname"
            aria-invalid={formatError ? true : undefined}
            className="pr-10"
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
          />
          <span className="absolute inset-y-0 right-3 flex items-center">
            {isFetching ? (
              <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
            ) : parsed.success && !sameAsCurrent && availability ? (
              availability.available ? (
                <Check className="size-4 text-success" aria-hidden="true" />
              ) : (
                <X className="size-4 text-destructive" aria-hidden="true" />
              )
            ) : null}
          </span>
        </div>
        {formatError ? (
          <FieldError>{usernameSchema.safeParse(value).error?.issues[0]?.message}</FieldError>
        ) : parsed.success && !sameAsCurrent && availability && !availability.available ? (
          <FieldError>{onboardingCopy.username.taken}</FieldError>
        ) : null}
        <p
          className={cn(
            "mt-1.5 text-[12px] text-muted-foreground",
            available && "font-medium text-success",
          )}
        >
          aurevia.in/c/{value || "yourname"}
        </p>
      </div>

      <Button type="submit" size="lg" loading={setUsername.isPending} disabled={!canSubmit}>
        {setUsername.isPending ? onboardingCopy.saving : onboardingCopy.next}
      </Button>
    </form>
  );
}
