"use client";

import { ArrowRight, Briefcase, ExternalLink, PartyPopper, Search } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { businessOnboardingCopy as copy } from "./copy";

import type { Route } from "next";

/** Step 5: next actions once the profile is live. */
export function StepDone({ slug }: { slug: string | null }) {
  const actions = [
    ...(slug
      ? [{ href: `/b/${slug}` as Route, label: copy.done.viewProfile, icon: ExternalLink }]
      : []),
    { href: "/business/jobs/new" as Route, label: copy.done.postJob, icon: Briefcase },
    { href: "/business/creators" as Route, label: copy.done.findCreators, icon: Search },
  ];

  return (
    <div className="flex flex-col items-center gap-6 py-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary-soft">
        <PartyPopper className="size-8 text-primary" aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {copy.done.heading}
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">{copy.done.body}</p>
      </div>
      <div className="grid w-full gap-3 sm:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.href} className="transition-shadow duration-150 hover:shadow-md">
              <CardContent className="p-0">
                <Link
                  href={action.href}
                  className="flex flex-col items-center gap-2 px-4 py-5 text-[14px] font-semibold text-foreground"
                >
                  <Icon className="size-5 text-primary" aria-hidden="true" />
                  {action.label}
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <Button asChild variant="ghost">
        <Link href="/business">
          {copy.done.goHome}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
