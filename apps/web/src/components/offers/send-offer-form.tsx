"use client";

import {
  DELIVERABLES,
  OFFER_LIMITS,
  toISTDateString,
  type OfferView,
  type Deliverable,
} from "@aurevia/shared";
import { useRef, useState } from "react";

import { ChipGroup, Field, chipClass, toggle } from "@/components/business-jobs/form-fields";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useSendOffer } from "@/lib/api/offers";
import {
  emptyOfferForm,
  toOfferInput,
  validateOfferForm,
  type OfferFormErrors,
  type OfferFormValues,
} from "@/lib/offer-form";

import { sendOfferCopy as copy } from "./copy";

const deliverableOptions = DELIVERABLES.filter((d) => d.value !== "CUSTOM");

export interface OfferRate {
  deliverable: Deliverable;
  pricePaise: number;
}

/**
 * Title, brief, deliverables, amount, deliver-by and an optional message. A rate-card row
 * pre-fills deliverable, title and amount. Errors show after the first submit attempt.
 */
export function SendOfferForm({
  creatorId,
  rate,
  onSent,
  onCancel,
}: {
  creatorId: string;
  rate?: OfferRate | null;
  onSent: (offer: OfferView) => void;
  onCancel: () => void;
}) {
  const send = useSendOffer();
  const [values, setValues] = useState<OfferFormValues>(() => emptyOfferForm(rate));
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errors: OfferFormErrors = submitted ? validateOfferForm(values) : {};
  const err = (key: keyof OfferFormValues) => (errors[key] ? copy.errors[errors[key]] : undefined);
  const set = <K extends keyof OfferFormValues>(key: K, value: OfferFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));
  const [tomorrow] = useState(() => toISTDateString(new Date(Date.now() + 24 * 60 * 60 * 1000)));

  const submit = () => {
    setSubmitted(true);
    const found = validateOfferForm(values);
    const first = Object.keys(found)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    send.mutate(toOfferInput(creatorId, values), {
      onSuccess: (response) => onSent(response.data),
    });
  };

  const described = (key: keyof OfferFormValues) => ({
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `offer-${key}-error` : undefined,
    "data-field": key,
  });

  return (
    <form
      ref={formRef}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Field id="offer-title" label={copy.titleLabel} error={err("title")}>
        <Input
          id="offer-title"
          maxLength={OFFER_LIMITS.titleMax}
          placeholder={copy.titlePlaceholder}
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
          {...described("title")}
        />
      </Field>

      <Field id="offer-brief" label={copy.briefLabel} error={err("brief")}>
        <Textarea
          id="offer-brief"
          rows={3}
          maxLength={OFFER_LIMITS.briefMax}
          placeholder={copy.briefPlaceholder}
          value={values.brief}
          onChange={(e) => set("brief", e.target.value)}
          {...described("brief")}
        />
      </Field>

      <ChipGroup label={copy.deliverablesLabel} error={err("deliverables")}>
        {deliverableOptions.map((d, i) => {
          const active = values.deliverables.includes(d.value);
          return (
            <button
              key={d.value}
              type="button"
              aria-pressed={active}
              data-field={i === 0 ? "deliverables" : undefined}
              className={chipClass(active)}
              onClick={() =>
                set(
                  "deliverables",
                  toggle(values.deliverables, d.value, OFFER_LIMITS.deliverablesMax),
                )
              }
            >
              {d.label}
            </button>
          );
        })}
      </ChipGroup>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="offer-amount"
          label={copy.amountLabel}
          error={err("amount")}
          hint={copy.amountHint}
        >
          <Input
            id="offer-amount"
            inputMode="numeric"
            placeholder="8,000"
            value={values.amount}
            onChange={(e) => set("amount", e.target.value)}
            {...described("amount")}
          />
        </Field>
        <Field id="offer-deliverBy" label={copy.deliverByLabel} error={err("deliverBy")}>
          <Input
            id="offer-deliverBy"
            type="date"
            min={tomorrow}
            value={values.deliverBy}
            onChange={(e) => set("deliverBy", e.target.value)}
            {...described("deliverBy")}
          />
        </Field>
      </div>

      <Field id="offer-message" label={copy.messageLabel}>
        <Textarea
          id="offer-message"
          rows={2}
          maxLength={OFFER_LIMITS.messageMax}
          placeholder={copy.messagePlaceholder}
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
        />
      </Field>

      <p className="text-[12px] text-muted-foreground">
        {copy.expiryNote(OFFER_LIMITS.expiryDays)}
      </p>

      {send.isError ? (
        <p role="alert" className="text-[13px] font-medium text-destructive">
          {send.error instanceof ApiError ? send.error.message : copy.failed}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {copy.cancel}
        </Button>
        <Button type="submit" loading={send.isPending}>
          {copy.send}
        </Button>
      </div>
    </form>
  );
}
