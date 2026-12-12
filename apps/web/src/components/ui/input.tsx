import { cn } from "@/lib/utils";

import type { ComponentProps, ComponentPropsWithoutRef } from "react";

/** Field box shared by inputs and composite fields (e.g. the phone input). */
export const fieldClass = cn(
  "flex h-12 w-full items-center rounded-lg border border-input bg-card text-[15px] text-foreground",
  "transition-[border-color,box-shadow] duration-150 ease-out-soft",
  "focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15",
);

/** Accepts `ref` (React 19 passes it as a prop). */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        fieldClass,
        "px-3.5 outline-none placeholder:text-muted-foreground",
        "aria-invalid:border-destructive aria-invalid:focus:ring-destructive/15",
        className,
      )}
      {...props}
    />
  );
}

/** Accepts `ref` (React 19 passes it as a prop). */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-24 w-full resize-y rounded-lg border border-input bg-card px-3.5 py-2.5 text-[15px] text-foreground outline-none",
        "transition-[border-color,box-shadow] duration-150 ease-out-soft placeholder:text-muted-foreground",
        "focus:border-primary focus:ring-3 focus:ring-primary/15",
        "aria-invalid:border-destructive aria-invalid:focus:ring-destructive/15",
        className,
      )}
      {...props}
    />
  );
}

export function FieldLabel({ className, ...props }: ComponentPropsWithoutRef<"label">) {
  return (
    // Design-system primitive: the consumer passes htmlFor (or wraps its own control)
    // through props, which this rule cannot see from here.
    // eslint-disable-next-line jsx-a11y/label-has-associated-control
    <label
      className={cn("mb-1.5 block text-[13px] leading-5 font-semibold text-foreground", className)}
      {...props}
    />
  );
}

export function FieldError({ className, ...props }: ComponentPropsWithoutRef<"p">) {
  return (
    <p
      role="alert"
      className={cn(
        "mt-1.5 animate-fade-up text-[12px] leading-4 font-medium text-destructive-soft-foreground",
        className,
      )}
      {...props}
    />
  );
}
