"use client";

import {
  BUSINESS_LIMITS,
  updateBusinessBillingSchema,
  type BusinessBillingView,
  type BusinessProfileMe,
} from "@aurevia/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessBilling, useUpdateBusinessBilling } from "@/lib/api/business-profile";

import { businessOnboardingCopy as copy } from "./copy";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Field =
  "legalName" | "gstin" | "line1" | "line2" | "city" | "state" | "pincode" | "invoiceEmail";

function initialValues(
  billing: BusinessBillingView | undefined,
  profile: BusinessProfileMe,
): Record<Field, string> {
  const address = billing?.billingAddress;
  return {
    legalName: billing?.legalName ?? "",
    gstin: billing?.gstin ?? "",
    line1: address?.line1 ?? "",
    line2: address?.line2 ?? "",
    city: address?.city ?? profile.city?.name ?? "",
    state: address?.state ?? profile.state ?? profile.city?.state ?? "",
    pincode: address?.pincode ?? "",
    invoiceEmail: billing?.invoiceEmail ?? "",
  };
}

/**
 * Step 4: GST invoice details. Private (invoices only); "later" is allowed in the wizard.
 * `mode="editor"` (profile editor) drops "later" and saves in place.
 */
export function StepBilling(props: {
  profile: BusinessProfileMe;
  onDone: () => void;
  finishing?: boolean;
  mode?: "wizard" | "editor";
}) {
  const { data: billing, isLoading } = useBusinessBilling();
  if (isLoading) return <Skeleton className="h-96 w-full" />;
  return <BillingForm {...props} billing={billing} />;
}

function BillingForm({
  profile,
  billing,
  onDone,
  finishing = false,
  mode = "wizard",
}: {
  profile: BusinessProfileMe;
  billing: BusinessBillingView | undefined;
  onDone: () => void;
  finishing?: boolean;
  mode?: "wizard" | "editor";
}) {
  const editor = mode === "editor";
  const save = useUpdateBusinessBilling();
  const [values, setValues] = useState(() => initialValues(billing, profile));
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const field = (name: Field): ComponentPropsWithoutRef<"input"> => ({
    id: `billing-${name}`,
    value: values[name],
    "aria-invalid": errors[name] ? true : undefined,
    onChange: (event) => setValues((v) => ({ ...v, [name]: event.target.value })),
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = updateBusinessBillingSchema.safeParse({
          legalName: values.legalName,
          gstin: values.gstin.trim() || null,
          billingAddress: {
            line1: values.line1,
            line2: values.line2.trim() || null,
            city: values.city,
            state: values.state,
            pincode: values.pincode,
          },
          invoiceEmail: values.invoiceEmail,
        });
        if (!parsed.success) {
          const next: Partial<Record<Field, string>> = {};
          for (const issue of parsed.error.issues) {
            const key = issue.path[issue.path.length - 1] as Field;
            next[key] ??= issue.message;
          }
          setErrors(next);
          return;
        }
        setErrors({});
        save.mutate(parsed.data, { onSuccess: onDone, onError: () => toast.error(copy.saveError) });
      }}
    >
      <p className="flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {editor ? copy.billing.editorIntro : copy.billing.intro}
      </p>

      <Row label={copy.billing.legalName} name="legalName" error={errors.legalName}>
        <Input
          {...field("legalName")}
          maxLength={BUSINESS_LIMITS.legalNameMax}
          placeholder={copy.billing.legalNamePlaceholder}
        />
      </Row>
      <Row label={copy.billing.gstin} name="gstin" error={errors.gstin}>
        <Input
          {...field("gstin")}
          maxLength={15}
          className="uppercase"
          placeholder={copy.billing.gstinPlaceholder}
        />
      </Row>
      <Row label={copy.billing.line1} name="line1" error={errors.line1}>
        <Input {...field("line1")} maxLength={200} autoComplete="address-line1" />
      </Row>
      <Row label={copy.billing.line2} name="line2" error={errors.line2}>
        <Input {...field("line2")} maxLength={200} autoComplete="address-line2" />
      </Row>
      <div className="grid gap-5 sm:grid-cols-3">
        <Row label={copy.billing.city} name="city" error={errors.city}>
          <Input {...field("city")} maxLength={80} autoComplete="address-level2" />
        </Row>
        <Row label={copy.billing.state} name="state" error={errors.state}>
          <Input {...field("state")} maxLength={80} autoComplete="address-level1" />
        </Row>
        <Row label={copy.billing.pincode} name="pincode" error={errors.pincode}>
          <Input
            {...field("pincode")}
            inputMode="numeric"
            maxLength={6}
            autoComplete="postal-code"
          />
        </Row>
      </div>
      <Row label={copy.billing.invoiceEmail} name="invoiceEmail" error={errors.invoiceEmail}>
        <Input
          {...field("invoiceEmail")}
          type="email"
          autoComplete="email"
          placeholder={copy.billing.invoiceEmailPlaceholder}
        />
      </Row>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {editor ? null : (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled={save.isPending || finishing}
            onClick={onDone}
          >
            {copy.billing.later}
          </Button>
        )}
        <Button type="submit" size={editor ? "md" : "lg"} loading={save.isPending || finishing}>
          {save.isPending || finishing
            ? copy.saving
            : editor
              ? copy.billing.save
              : copy.billing.finish}
        </Button>
      </div>
    </form>
  );
}

function Row({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: Field;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <FieldLabel htmlFor={`billing-${name}`}>{label}</FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : null}
    </div>
  );
}
