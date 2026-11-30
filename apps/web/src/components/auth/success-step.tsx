"use client";

import { UserRole } from "@aurevia/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { roleHomePath } from "@/lib/auth/role-routes";

import { SuccessBurst } from "./auth-parts";
import { loggedInStep, readyStep, type SelfAssignableRole } from "./copy";

const REDIRECT_AFTER_MS = 1200;

/**
 * Returning user: tick + confetti, then straight to their dashboard.
 * `activeRole` is null only for the edge case of an existing user who
 * verified before ever picking a role — that sends them into onboarding too.
 */
export function LoggedInStep({ activeRole }: { activeRole: UserRole | null }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push(roleHomePath(activeRole));
    }, REDIRECT_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [router, activeRole]);

  return (
    <div className="flex flex-col items-center text-center" role="status">
      <SuccessBurst />
      <h1 className="font-display text-[28px] leading-9 font-bold text-foreground">
        {activeRole ? loggedInStep.heading : loggedInStep.noRoleHeading}
      </h1>
      <p className="mt-1 text-[14px] text-muted-foreground">
        {activeRole ? loggedInStep.redirecting : loggedInStep.noRoleRedirecting}
      </p>
      <span className="mt-6 h-1 w-24 overflow-hidden rounded-full bg-muted">
        <span className="block h-full origin-left animate-grow-x rounded-full bg-primary" />
      </span>
    </div>
  );
}

/** New account, step 3 of 3: ready screen with the next step for the chosen role. */
export function AccountReadyStep({ role }: { role: SelfAssignableRole }) {
  const copy = readyStep[role];
  const next = role === UserRole.CREATOR ? "/creator/onboarding" : roleHomePath(role);

  return (
    <div className="flex flex-col items-center text-center" role="status">
      <SuccessBurst />
      <h1 className="font-display text-[28px] leading-9 font-bold text-foreground">
        {copy.heading}
      </h1>
      <p className="mt-1 max-w-72 text-[14px] text-muted-foreground">{copy.summary}</p>

      <Button size="lg" className="mt-8 w-full text-[15px]" asChild>
        <Link href={next}>
          {copy.cta}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
