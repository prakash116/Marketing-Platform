"use client";

import { Briefcase, MessageSquare, Pencil, UserPlus } from "lucide-react";
import Link from "next/link";

import { MessageButton } from "@/components/chat/message-button";
import { ConnectButton } from "@/components/connections/connect-button";
import { Button } from "@/components/ui/button";

import { businessPageCopy as copy } from "./copy";
import { BUSINESS_SECTION_IDS } from "./section-model";
import { useBusinessViewer } from "./use-business-viewer";

import type { PublicBusinessProfile } from "@aurevia/shared";

type Props = { profile: PublicBusinessProfile; roleHint: string | null };

const hasOpenJobs = (profile: PublicBusinessProfile) =>
  profile.sections.openJobs && profile.openJobs.length > 0;

/**
 * Closing band. Creators and visitors get "Want to work with <name>?" with View open jobs +
 * Connect; the owner sees how creators see the page with Edit profile / Post a job.
 * Another business sees nothing here (the hero's Connect is enough).
 */
export function BusinessFooterCta({ profile, roleHint }: Props) {
  const { role, viewer, loginNext } = useBusinessViewer(profile, roleHint);
  if (role === "business") return null;
  const self = role === "self";

  return (
    <section
      aria-labelledby="business-cta-title"
      className="rounded-3xl bg-linear-to-br from-brand-panel-from to-brand-panel-to px-6 py-10 text-center sm:px-10"
    >
      <h2
        id="business-cta-title"
        className="font-display text-[24px] leading-8 font-bold text-primary-foreground sm:text-[28px]"
      >
        {self ? copy.cta.selfTitle : copy.cta.title(profile.businessName)}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[14px] text-primary-foreground/75">
        {self ? copy.cta.selfBody : copy.cta.body}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {self ? (
          <>
            <Button size="lg" variant="accent" asChild>
              <Link href="/business/jobs/new">
                <Briefcase aria-hidden="true" /> {copy.actions.postJob}
              </Link>
            </Button>
            <Button size="lg" className={outlineOnBrand} asChild>
              <Link href="/business/profile">
                <Pencil aria-hidden="true" /> {copy.actions.editProfile}
              </Link>
            </Button>
          </>
        ) : (
          <>
            {hasOpenJobs(profile) ? (
              <Button size="lg" variant="accent" asChild>
                <a href={`#${BUSINESS_SECTION_IDS.openJobs}`}>
                  <Briefcase aria-hidden="true" /> {copy.actions.viewJobs}
                </a>
              </Button>
            ) : null}
            {role === "anonymous" ? (
              <Button size="lg" className={outlineOnBrand} asChild>
                <Link href={loginNext} prefetch={false}>
                  <UserPlus aria-hidden="true" /> {copy.actions.connect}
                </Link>
              </Button>
            ) : (
              <ConnectButton
                target={{ businessId: profile.id }}
                status={viewer.connectionStatus}
                name={profile.businessName}
                size="lg"
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

const outlineOnBrand =
  "border border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10";

/**
 * Phone-only sticky bottom bar: Message + View open jobs for creators, login links for
 * visitors, Connect for other businesses. Hidden for the owner and on ≥1024px screens.
 */
export function BusinessMobileBar({ profile, roleHint }: Props) {
  const { role, viewer, loginNext } = useBusinessViewer(profile, roleHint);
  if (role === "self") return null;
  const jobs = hasOpenJobs(profile);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-5xl gap-2 [&>*]:h-12 [&>*]:flex-1">
        {role === "anonymous" ? (
          <Button variant="secondary" asChild>
            <Link href={loginNext} prefetch={false}>
              <MessageSquare aria-hidden="true" /> {copy.actions.message}
            </Link>
          </Button>
        ) : role === "creator" ? (
          <MessageButton
            target={{ businessId: profile.id }}
            canMessage={viewer.canMessage}
            lockedHint={copy.actions.messageLocked}
            ariaLabel={copy.actions.messageNamed(profile.businessName)}
            size="lg"
            className="[&>button]:h-12 [&>button]:w-full"
          />
        ) : (
          <ConnectButton
            target={{ businessId: profile.id }}
            status={viewer.connectionStatus}
            name={profile.businessName}
            size="lg"
          />
        )}
        {jobs && role !== "business" ? (
          <Button asChild>
            <a href={`#${BUSINESS_SECTION_IDS.openJobs}`}>
              <Briefcase aria-hidden="true" /> {copy.actions.viewJobs}
            </a>
          </Button>
        ) : role === "anonymous" ? (
          <Button asChild>
            <Link href={loginNext} prefetch={false}>
              <UserPlus aria-hidden="true" /> {copy.actions.connect}
            </Link>
          </Button>
        ) : role === "creator" ? (
          <ConnectButton
            target={{ businessId: profile.id }}
            status={viewer.connectionStatus}
            name={profile.businessName}
            size="lg"
          />
        ) : null}
      </div>
    </div>
  );
}
