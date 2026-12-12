"use client";

import { REVIEW_LIMITS } from "@aurevia/shared";
import { Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useLeaveReview } from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

import { contractDetailCopy as copy } from "./copy";

/** Five stars as a radio group: arrow keys move, the number keys are not needed. */
export function StarInput({
  value,
  onChange,
  invalid,
  describedBy,
}: {
  value: number;
  onChange: (n: number) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={copy.ratingLabel}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="flex gap-1"
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const checked = value === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={copy.star(n)}
            tabIndex={checked || (value === 0 && n === 1) ? 0 : -1}
            onClick={() => onChange(n)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                onChange(Math.min(5, (value || 0) + 1));
              } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                onChange(Math.max(1, (value || 2) - 1));
              }
            }}
            className="rounded-md p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star
              aria-hidden="true"
              className={cn(
                "size-7 transition-colors",
                n <= value ? "fill-warning text-warning" : "text-border",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

export function StarsReadOnly({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={copy.star(rating)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn("size-4", n <= rating ? "fill-warning text-warning" : "text-border")}
        />
      ))}
    </span>
  );
}

/** Leave a review once the contract is approved (business → creator, or creator → business). */
export function ReviewForm({
  contractId,
  side,
  name,
}: {
  contractId: string;
  side: "creator" | "business";
  name: string;
}) {
  const leave = useLeaveReview(contractId, side);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const max =
    side === "creator" ? REVIEW_LIMITS.creatorReviewTextMax : REVIEW_LIMITS.businessReviewTextMax;

  const submit = () => {
    setTried(true);
    if (!rating) return;
    leave.mutate(
      { rating, text: text.trim() || undefined },
      {
        onSuccess: () => toast.success(copy.reviewThanks),
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <h3 className="text-[15px] font-semibold text-foreground">{copy.reviewTitle(name)}</h3>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{copy.reviewBody}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <StarInput
          value={rating}
          onChange={setRating}
          invalid={tried && !rating}
          describedBy={tried && !rating ? "review-rating-error" : undefined}
        />
        {tried && !rating ? (
          <FieldError id="review-rating-error">{copy.ratingRequired}</FieldError>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="review-text">{copy.reviewTextLabel}</FieldLabel>
        <Textarea
          id="review-text"
          rows={3}
          maxLength={max}
          placeholder={copy.reviewPlaceholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <Button type="submit" loading={leave.isPending} className="self-start">
        {copy.submitReview}
      </Button>
    </form>
  );
}
