"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useBusinessMe } from "@/lib/api/business";

import { businessShellCopy } from "./copy";

/** Shown on every business page until the onboarding wizard is finished (not on the wizard itself). */
export function OnboardingBanner() {
  const pathname = usePathname();
  const { data } = useBusinessMe();
  if (!data || data.onboardingCompleted || pathname.startsWith("/business/onboarding")) {
    return null;
  }
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 border-b border-primary/20 bg-primary/8 px-4 py-2.5 text-[14px] lg:px-8"
    >
      <Sparkles className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="flex-1 text-foreground">{businessShellCopy.onboardingBanner}</p>
      <Link
        href="/business/onboarding"
        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
      >
        {businessShellCopy.onboardingCta}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
