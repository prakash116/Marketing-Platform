"use client";

import { CREATOR_LIMITS } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useSetCategories, useSetTypes } from "@/lib/api/creator";
import { useLookups } from "@/lib/api/lookups";
import { cn } from "@/lib/utils";

import { onboardingCopy } from "./copy";

import type { CreatorMe, LookupItem } from "@aurevia/shared";

function Picker({
  legend,
  options,
  selected,
  max,
  onToggle,
}: {
  legend: string;
  options: LookupItem[];
  selected: string[];
  max: number;
  onToggle: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-semibold text-foreground">
        {legend} ({selected.length}/{max})
      </legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const checked = selected.includes(option.id);
          const disabled = !checked && selected.length >= max;
          return (
            <label
              key={option.id}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card px-2 text-center text-[13px] font-medium text-text-secondary transition-colors duration-150",
                "has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-soft-foreground",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                disabled={disabled}
                onChange={() => onToggle(option.id)}
              />
              {option.name}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function StepNiche({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const { data: lookups } = useLookups();
  const [types, setTypes] = useState<string[]>(me.types.map((t) => t.id));
  const [categories, setCategories] = useState<string[]>(me.categories.map((c) => c.id));
  const setTypesMutation = useSetTypes();
  const setCategoriesMutation = useSetCategories();

  const toggle = (list: string[], set: (next: string[]) => void, id: string, max: number) => {
    if (list.includes(id)) set(list.filter((x) => x !== id));
    else if (list.length < max) set([...list, id]);
  };

  const saving = setTypesMutation.isPending || setCategoriesMutation.isPending;

  return (
    <div className="flex flex-col gap-6">
      <Picker
        legend={onboardingCopy.niche.types}
        options={lookups?.creatorTypes ?? []}
        selected={types}
        max={CREATOR_LIMITS.typesMax}
        onToggle={(id) => toggle(types, setTypes, id, CREATOR_LIMITS.typesMax)}
      />
      <Picker
        legend={onboardingCopy.niche.categories}
        options={lookups?.categories ?? []}
        selected={categories}
        max={CREATOR_LIMITS.categoriesMax}
        onToggle={(id) => toggle(categories, setCategories, id, CREATOR_LIMITS.categoriesMax)}
      />

      <Button
        type="button"
        size="lg"
        loading={saving}
        disabled={types.length === 0 || categories.length === 0}
        onClick={() => {
          setTypesMutation.mutate(
            { ids: types },
            {
              onSuccess: () => {
                setCategoriesMutation.mutate(
                  { ids: categories },
                  {
                    onSuccess: onDone,
                    onError: () => toast.error("Couldn't save categories. Please try again."),
                  },
                );
              },
              onError: () => toast.error("Couldn't save types. Please try again."),
            },
          );
        }}
      >
        {saving ? onboardingCopy.saving : onboardingCopy.next}
      </Button>
    </div>
  );
}
