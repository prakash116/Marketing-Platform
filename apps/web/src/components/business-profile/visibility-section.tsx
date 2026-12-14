"use client";

import { BUSINESS_VISIBILITY_KEYS, type BusinessProfileMe } from "@aurevia/shared";
import { Info } from "lucide-react";
import { toast } from "sonner";

import { usePatchBusinessProfile } from "@/lib/api/business-profile";
import { cn } from "@/lib/utils";

import { profileEditorCopy as copy } from "./copy";
import { SectionCard } from "./section-card";

/** Toggles for the optional public sections; each switch saves on its own. */
export function VisibilitySection({ profile }: { profile: BusinessProfileMe }) {
  const patch = usePatchBusinessProfile();
  // While a toggle is saving, show the value being saved rather than the stale one.
  const pendingVisibility = patch.isPending ? patch.variables.visibility : undefined;

  return (
    <SectionCard
      id="visibility"
      title={copy.sections.visibility.title}
      description={copy.sections.visibility.description}
    >
      <ul className="flex flex-col divide-y divide-border">
        {BUSINESS_VISIBILITY_KEYS.map((key) => {
          const item = copy.visibility.items[key];
          const checked = pendingVisibility?.[key] ?? profile.visibility[key];
          const id = `visibility-${key}`;
          return (
            <li key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0">
              <div className="min-w-0">
                <label htmlFor={id} className="text-[14px] font-medium text-foreground">
                  {item.label}
                </label>
                <p id={`${id}-hint`} className="text-[12px] text-muted-foreground">
                  {item.hint}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-12 text-right text-[12px] text-muted-foreground"
                >
                  {checked ? copy.visibility.on : copy.visibility.off}
                </span>
                <input
                  id={id}
                  type="checkbox"
                  role="switch"
                  aria-describedby={`${id}-hint`}
                  checked={checked}
                  disabled={patch.isPending}
                  onChange={(event) =>
                    patch.mutate(
                      { visibility: { [key]: event.target.checked } },
                      { onError: () => toast.error(copy.visibility.error) },
                    )
                  }
                  className={cn(
                    "relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-muted-foreground/40 transition-colors duration-150 outline-none",
                    "before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-card before:shadow before:transition-transform before:duration-150",
                    "checked:bg-primary checked:before:translate-x-5",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70",
                  )}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-[12px] text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {copy.visibility.alwaysShown}
      </p>
    </SectionCard>
  );
}
