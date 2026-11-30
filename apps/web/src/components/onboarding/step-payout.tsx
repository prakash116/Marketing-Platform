"use client";

import { GSTIN_REGEX, payoutSchema } from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { useSetPayout } from "@/lib/api/creator";

import { onboardingCopy } from "./copy";

import type { CreatorMe } from "@aurevia/shared";

// `payoutSchema.gstin` is `.nullish()` — it accepts omitted/null, not an empty string, so an
// untouched text input (which is always "") would fail its regex. This form-only schema widens
// just that one field to "empty string is fine," and the submit handler converts "" -> null
// before the real `payoutSchema` (and the API) ever sees it.
const formSchema = payoutSchema.extend({
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || GSTIN_REGEX.test(v), "must be a 15-character GSTIN"),
});
type FormValues = z.infer<typeof formSchema>;

export function StepPayout({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const setPayout = useSetPayout();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onTouched",
    defaultValues: {
      upiId: me.payout?.upiId ?? "",
      pan: "",
      legalName: me.payout?.legalName ?? "",
      gstin: me.payout?.gstin ?? "",
    },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => {
        setPayout.mutate(
          { ...values, gstin: values.gstin || null },
          {
            onSuccess: onDone,
            onError: () => toast.error("Couldn't save payout details. Check the format and retry."),
          },
        );
      })}
      className="flex flex-col gap-5"
    >
      <div>
        <FieldLabel htmlFor="upiId">{onboardingCopy.payout.upiId}</FieldLabel>
        <Input
          id="upiId"
          placeholder={onboardingCopy.payout.upiIdPlaceholder}
          aria-invalid={errors.upiId ? true : undefined}
          {...register("upiId")}
        />
        {errors.upiId ? <FieldError>{errors.upiId.message}</FieldError> : null}
      </div>

      <div>
        <FieldLabel htmlFor="pan">{onboardingCopy.payout.pan}</FieldLabel>
        <Input
          id="pan"
          placeholder={onboardingCopy.payout.panPlaceholder}
          aria-invalid={errors.pan ? true : undefined}
          {...register("pan")}
        />
        {errors.pan ? <FieldError>{errors.pan.message}</FieldError> : null}
      </div>

      <div>
        <FieldLabel htmlFor="legalName">{onboardingCopy.payout.legalName}</FieldLabel>
        <Input
          id="legalName"
          placeholder={onboardingCopy.payout.legalNamePlaceholder}
          aria-invalid={errors.legalName ? true : undefined}
          {...register("legalName")}
        />
        {errors.legalName ? <FieldError>{errors.legalName.message}</FieldError> : null}
      </div>

      <div>
        <FieldLabel htmlFor="gstin">{onboardingCopy.payout.gstin}</FieldLabel>
        <Input
          id="gstin"
          placeholder={onboardingCopy.payout.gstinPlaceholder}
          aria-invalid={errors.gstin ? true : undefined}
          {...register("gstin")}
        />
        {errors.gstin ? <FieldError>{errors.gstin.message}</FieldError> : null}
      </div>

      <div className="flex gap-3">
        <Button type="button" variant="secondary" className="flex-1" onClick={onDone}>
          {onboardingCopy.skip}
        </Button>
        <Button type="submit" className="flex-1" loading={setPayout.isPending}>
          {onboardingCopy.finish}
        </Button>
      </div>
    </form>
  );
}
