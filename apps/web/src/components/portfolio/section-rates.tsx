"use client";

import { type Deliverable, formatINRCompact } from "@aurevia/shared";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";

import { ratesCopy } from "./copy";
import { HireDialog } from "./hire-dialog";
import { SectionHeading } from "./section-heading";
import { platformLabel } from "./section-social";

import type { SectionProps } from "./sections";
import type { Route } from "next";

/**
 * Rate card grouped by platform. Prices show as ₹40,000 (no .00). Each row's Hire button
 * pre-selects that deliverable: a business gets the invite dialog with the message drafted,
 * a logged-out viewer goes to login with a return path, the owner and other creators see
 * no button (they cannot hire).
 */
export function RatesSection({ profile }: SectionProps) {
  const { user, hydrated } = useSession();
  const [hireFor, setHireFor] = useState<{ deliverable: Deliverable; pricePaise: number } | null>(
    null,
  );

  const isSelf =
    profile.viewer.isSelf || (hydrated && user?.profiles.creator?.username === profile.username);
  const role = hydrated ? (user?.activeRole ?? null) : null;
  const showHire = !isSelf && (role === null || role === "BUSINESS");
  const loginNext = `/login?next=${encodeURIComponent(`/c/${profile.username}`)}` as Route;

  return (
    <div>
      <SectionHeading sectionKey="rates" aside={ratesCopy.startingFrom}>
        {ratesCopy.title}
      </SectionHeading>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {profile.rateGroups.map((group) => (
          <section
            key={group.platform}
            aria-label={group.label}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_18px_40px_-30px_rgb(15_23_42/0.35)]"
          >
            <h3 className="flex items-center gap-2 border-b border-border bg-linear-to-r from-accent-50 via-card to-[#fff1ea] px-5 py-3 text-[12px] font-bold tracking-[0.14em] text-foreground uppercase dark:from-accent-500/15 dark:via-card dark:to-coral-500/10">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-linear-to-r from-accent-500 to-coral-500"
              />
              {group.label}
            </h3>
            <ul className="divide-y divide-border">
              {group.rates.map((rate, index) => (
                <li
                  key={index}
                  className="flex items-center gap-3 px-5 py-4 transition hover:bg-muted/40"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-foreground">{rate.label}</p>
                    {rate.note ? (
                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">{rate.note}</p>
                    ) : null}
                  </div>
                  <p className="shrink-0 font-display text-[20px] font-extrabold text-foreground tabular-nums">
                    {formatINRCompact(rate.pricePaise)}
                  </p>
                  {showHire ? (
                    role === "BUSINESS" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setHireFor({ deliverable: rate.deliverable, pricePaise: rate.pricePaise })
                        }
                        aria-label={ratesCopy.hireFor(rate.label)}
                      >
                        {ratesCopy.hire}
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" asChild>
                        <Link
                          href={loginNext}
                          prefetch={false}
                          aria-label={ratesCopy.hireFor(rate.label)}
                        >
                          {ratesCopy.hire}
                        </Link>
                      </Button>
                    )
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {role === "BUSINESS" && !isSelf ? (
        <HireDialog
          open={hireFor !== null}
          onOpenChange={(open) => !open && setHireFor(null)}
          creatorName={profile.displayName}
          inviteId={profile.inviteId}
          deliverable={hireFor?.deliverable ?? null}
          pricePaise={hireFor?.pricePaise ?? null}
        />
      ) : null}
    </div>
  );
}

export { platformLabel };
