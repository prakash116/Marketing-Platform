"use client";

import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";

import { AccountSection } from "@/components/business-settings/account-section";
import { businessSettingsCopy as copy } from "@/components/business-settings/copy";
import { DeleteSection } from "@/components/business-settings/delete-section";
import { NotificationsSection } from "@/components/business-settings/notifications-section";
import { SessionsSection } from "@/components/business-settings/sessions-section";
import { Card } from "@/components/ui/card";
import { useSession } from "@/hooks/use-session";

/** Account, notification emails, sign-in and account deletion (profile/billing live in the editor). */
export default function BusinessSettingsPage() {
  const { user } = useSession();
  if (!user) return null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <header>
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="mt-1 text-[14px] text-text-secondary">{copy.subtitle}</p>
      </header>

      <AccountSection user={user} />

      <Card className="transition-colors hover:border-primary/50">
        <Link
          href="/business/profile"
          className="flex items-center gap-4 rounded-xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">
              {copy.profileLink.title}
            </span>
            <span className="block text-[13px] text-text-secondary">{copy.profileLink.body}</span>
          </span>
          <span className="sr-only">{copy.profileLink.action}</span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </Card>

      <NotificationsSection hasEmail={Boolean(user.email)} />
      <SessionsSection />
      <DeleteSection />
    </div>
  );
}
