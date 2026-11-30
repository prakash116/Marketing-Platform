"use client";

import { CREATOR_LIMITS, DELIVERABLES, formatINR } from "@aurevia/shared";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSetRates } from "@/lib/api/creator";

import { onboardingCopy } from "./copy";

import type { CreatorMe, Deliverable, RatesInput } from "@aurevia/shared";

type DraftRate = RatesInput["rates"][number];

export function StepRates({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const [rates, setRates] = useState<DraftRate[]>(
    me.rates.map((r) => ({
      deliverable: r.deliverable,
      customLabel: r.customLabel,
      pricePaise: r.pricePaise,
      note: r.note,
    })),
  );
  const [deliverable, setDeliverable] = useState<Deliverable>("INSTA_REEL");
  const [customLabel, setCustomLabel] = useState("");
  const [price, setPrice] = useState("");
  const setRatesMutation = useSetRates();

  const addRate = () => {
    const rupees = Number(price);
    if (!Number.isFinite(rupees) || rupees <= 0) {
      toast.error("Enter a price greater than 0.");
      return;
    }
    if (deliverable === "CUSTOM" && !customLabel.trim()) {
      toast.error("Add a label for a custom deliverable.");
      return;
    }
    setRates((current) => [
      ...current,
      {
        deliverable,
        customLabel: deliverable === "CUSTOM" ? customLabel.trim() : null,
        pricePaise: Math.round(rupees * 100),
        note: null,
      },
    ]);
    setCustomLabel("");
    setPrice("");
  };

  return (
    <div className="flex flex-col gap-5">
      {rates.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {rates.map((rate, index) => (
            <li
              key={index}
              className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
            >
              <span className="text-[14px] font-medium text-foreground">
                {rate.deliverable === "CUSTOM"
                  ? rate.customLabel
                  : DELIVERABLES.find((d) => d.value === rate.deliverable)?.label}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-[14px] font-semibold text-foreground">
                  {formatINR(rate.pricePaise)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={onboardingCopy.rates.remove}
                  onClick={() => setRates((current) => current.filter((_, i) => i !== index))}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">{onboardingCopy.rates.empty}</p>
      )}

      <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
        <div>
          <FieldLabel htmlFor="deliverable">{onboardingCopy.rates.deliverable}</FieldLabel>
          <Select
            value={deliverable}
            onValueChange={(value) => setDeliverable(value as Deliverable)}
          >
            <SelectTrigger id="deliverable">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DELIVERABLES
                // CUSTOM can repeat (each with its own label); every other deliverable is
                // once-only per rateSchema's uniqueness rule, so hide it once it's in the list.
                .filter(
                  (option) =>
                    option.value === "CUSTOM" ||
                    rates.every((rate) => rate.deliverable !== option.value),
                )
                .map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        {deliverable === "CUSTOM" ? (
          <div>
            <FieldLabel htmlFor="customLabel">{onboardingCopy.rates.customLabel}</FieldLabel>
            <Input
              id="customLabel"
              placeholder={onboardingCopy.rates.customLabelPlaceholder}
              value={customLabel}
              onChange={(event) => setCustomLabel(event.target.value)}
            />
          </div>
        ) : null}

        <div>
          <FieldLabel htmlFor="price">{onboardingCopy.rates.price} (₹)</FieldLabel>
          <Input
            id="price"
            type="number"
            min={CREATOR_LIMITS.priceMinPaise / 100}
            step="1"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        </div>

        <Button type="button" variant="secondary" onClick={addRate}>
          <Plus aria-hidden="true" />
          {onboardingCopy.rates.add}
        </Button>
      </div>

      <Button
        type="button"
        size="lg"
        disabled={rates.length === 0}
        loading={setRatesMutation.isPending}
        onClick={() => {
          setRatesMutation.mutate(
            { rates },
            {
              onSuccess: onDone,
              onError: () => toast.error("Couldn't save your rate card. Please try again."),
            },
          );
        }}
      >
        {setRatesMutation.isPending ? onboardingCopy.saving : onboardingCopy.next}
      </Button>
    </div>
  );
}
