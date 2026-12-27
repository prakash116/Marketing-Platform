"use client";

import {
  DEMO_INDUSTRIES,
  DEMO_SLOTS,
  type DemoRequestReceipt,
  type DemoSlot,
  demoRequestSchema,
  isValidIndianMobile,
  toE164,
  toMobileDigits,
} from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ChipGroup, TextField } from "@/components/auth/form-fields";
import { asRoute } from "@/components/site-header/nav-config";
import { FieldError, FieldLabel, Textarea, fieldClass } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useCreateDemoRequest } from "@/lib/api/leads";
import { cn } from "@/lib/utils";

import { SLOT_WORDS, demoCopy } from "./copy";

const copy = demoCopy.form;

/**
 * What the visitor types. The phone is the 10 national digits here; the shared
 * schema wants E.164, so `toWire` converts before the request.
 */
const formSchema = demoRequestSchema.omit({ phone: true, source: true }).extend({
  phone: z.string().refine((v) => isValidIndianMobile(toMobileDigits(v)), copy.errors.phone),
  industry: z.enum(DEMO_INDUSTRIES, { error: copy.errors.industry }),
  slot: z.enum(DEMO_SLOTS, { error: copy.errors.slot }),
});
type FormValues = z.infer<typeof formSchema>;

export function toWire(values: FormValues, source: string) {
  return {
    ...values,
    phone: toE164(toMobileDigits(values.phone)),
    city: values.city || undefined,
    note: values.note || undefined,
    source,
  };
}

const INDUSTRY_OPTIONS = DEMO_INDUSTRIES.map((value) => ({
  value,
  label: copy.industries[value],
}));
const SLOT_OPTIONS = DEMO_SLOTS.map((value) => ({ value, label: copy.slots[value] }));

/** The card on /demo: name, phone, business, industry, slot, note. One request, one receipt. */
export function DemoForm({ source = "demo-page" }: { source?: string }) {
  const [receipt, setReceipt] = useState<(DemoRequestReceipt & { slot: DemoSlot }) | null>(null);
  const create = useCreateDemoRequest();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema), mode: "onTouched" });

  const isSubmitting = create.isPending;
  const failure = create.isError
    ? create.error instanceof ApiError && create.error.status === 429
      ? copy.errors.tooMany
      : copy.errors.failed
    : null;

  const submit = handleSubmit((values) => {
    create.mutate(toWire(values, source), {
      onSuccess: (response) => setReceipt({ ...response.data, slot: values.slot }),
    });
  });

  if (receipt) {
    return (
      <Done
        receipt={receipt}
        onAgain={() => {
          setReceipt(null);
          create.reset();
          reset();
        }}
      />
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5"
      aria-labelledby="demo-form-title"
    >
      <div>
        <h2
          id="demo-form-title"
          className="font-display text-[24px] leading-8 font-extrabold tracking-[-0.02em] text-foreground"
        >
          {copy.title}
        </h2>
        <p className="mt-1 text-[14px] leading-6 text-text-secondary">{copy.subtitle}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="demo-name"
          label={copy.name.label}
          placeholder={copy.name.placeholder}
          autoComplete="name"
          registration={register("name")}
          error={errors.name}
        />
        <div>
          <FieldLabel htmlFor="demo-phone">{copy.phone.label}</FieldLabel>
          <div className={cn(fieldClass, "gap-2.5 px-3.5", errors.phone && "border-destructive")}>
            <span
              className="shrink-0 text-[14px] font-semibold text-muted-foreground"
              aria-hidden="true"
            >
              {copy.phone.hint}
            </span>
            <input
              id="demo-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder={copy.phone.placeholder}
              aria-invalid={errors.phone ? true : undefined}
              className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              {...register("phone")}
            />
          </div>
          {errors.phone ? <FieldError>{errors.phone.message}</FieldError> : null}
        </div>
        <TextField
          id="demo-business"
          label={copy.businessName.label}
          placeholder={copy.businessName.placeholder}
          autoComplete="organization"
          registration={register("businessName")}
          error={errors.businessName}
        />
        <TextField
          id="demo-city"
          label={copy.city.label}
          placeholder={copy.city.placeholder}
          autoComplete="address-level2"
          registration={register("city")}
          error={errors.city}
        />
      </div>

      <ChipGroup
        legend={copy.industry.legend}
        options={INDUSTRY_OPTIONS}
        registration={register("industry")}
        error={errors.industry}
        columns={2}
      />
      <ChipGroup
        legend={copy.slot.legend}
        options={SLOT_OPTIONS}
        registration={register("slot")}
        error={errors.slot}
        columns={3}
      />

      <div>
        <FieldLabel htmlFor="demo-note">{copy.note.label}</FieldLabel>
        <Textarea
          id="demo-note"
          rows={3}
          placeholder={copy.note.placeholder}
          aria-invalid={errors.note ? true : undefined}
          {...register("note")}
        />
        {errors.note ? <FieldError>{errors.note.message}</FieldError> : null}
      </div>

      {failure ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[14px] leading-6 text-destructive"
        >
          {failure}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting || undefined}
        className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-pill bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-[15px] font-semibold text-white shadow-[0_12px_26px_-12px_rgb(124_58_237/0.8)] transition hover:opacity-95 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {copy.submitting}
          </>
        ) : (
          <>
            {copy.submit}
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </>
        )}
      </button>
      <p className="text-center text-[12.5px] leading-5 text-muted-foreground">{copy.consent}</p>
    </form>
  );
}

function Done({
  receipt,
  onAgain,
}: {
  receipt: DemoRequestReceipt & { slot: DemoSlot };
  onAgain: () => void;
}) {
  const done = demoCopy.done;
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5">
      <span className="grid size-12 place-items-center rounded-2xl bg-success/15 text-success">
        <CheckCircle2 className="size-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[12px] font-bold tracking-wider text-success uppercase">
          {done.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-[26px] leading-8 font-extrabold tracking-[-0.02em] text-foreground">
          {done.title}
        </h2>
        <p className="mt-3 text-[15px] leading-7 text-text-secondary">
          {done.body(SLOT_WORDS[receipt.slot])}
        </p>
      </div>
      <p className="rounded-xl bg-muted px-4 py-3 font-mono text-[13px] text-text-secondary">
        {done.reference}: {receipt.id}
      </p>
      <div>
        <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
          {done.meanwhile}
        </p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {done.links.map((link) => (
            <li key={link.href}>
              <Link
                href={asRoute(link.href)}
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-accent-700 hover:underline dark:text-accent-300"
              >
                {link.label}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={onAgain}
        className="self-start text-[14px] font-medium text-muted-foreground underline-offset-4 hover:underline"
      >
        {done.again}
      </button>
    </div>
  );
}
