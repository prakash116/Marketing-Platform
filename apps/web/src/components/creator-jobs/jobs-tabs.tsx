"use client";

import Link from "next/link";

import { jobsPageCopy } from "@/app/creator/jobs/copy";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOfferCounts } from "@/lib/api/offers";

const TABS = [
  { value: "browse", href: "/creator/jobs", label: jobsPageCopy.tabBrowse },
  { value: "saved", href: "/creator/jobs/saved", label: jobsPageCopy.tabSaved },
  {
    value: "applications",
    href: "/creator/jobs/applications",
    label: jobsPageCopy.tabApplications,
  },
  { value: "invites", href: "/creator/jobs/invites", label: jobsPageCopy.tabInvites },
  { value: "offers", href: "/creator/jobs/offers", label: jobsPageCopy.tabOffers },
] as const;

/** Browse · Saved · My applications · Invites · Offers — one link per page; Offers shows pending count. */
export function CreatorJobsTabs({ value }: { value: (typeof TABS)[number]["value"] }) {
  const counts = useOfferCounts("creator");
  const pending = counts.data?.pending ?? 0;
  return (
    <Tabs value={value}>
      <TabsList className="max-w-full overflow-x-auto">
        {TABS.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} asChild>
            <Link
              href={tab.href}
              aria-label={
                tab.value === "offers" && pending
                  ? jobsPageCopy.tabOffersPending(pending)
                  : undefined
              }
            >
              {tab.label}
              {tab.value === "offers" && pending ? (
                <span className="ml-1.5 min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-primary-foreground tabular-nums">
                  {pending}
                </span>
              ) : null}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
