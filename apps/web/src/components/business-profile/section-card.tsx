import { Button } from "@/components/ui/button";

import { profileEditorCopy as copy } from "./copy";

import type { ReactNode } from "react";

/** One editor section: anchored card with a heading (the section nav links to `#id`). */
export function SectionCard({
  id,
  title,
  description,
  aside,
  children,
}: {
  id: string;
  title: string;
  description: string;
  /** Right side of the header, e.g. a status badge. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-[16px] font-semibold text-foreground">
            {title}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** Save row for the text sections: an "unsaved changes" note and the button. */
export function SectionSave({ dirty, pending }: { dirty: boolean; pending: boolean }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
      {dirty ? (
        <span role="status" className="text-[12px] font-medium text-warning-soft-foreground">
          {copy.unsaved}
        </span>
      ) : null}
      <Button type="submit" loading={pending} disabled={!dirty && !pending}>
        {pending ? copy.saving : copy.save}
      </Button>
    </div>
  );
}
