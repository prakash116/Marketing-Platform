"use client";

import {
  formatINR,
  trendPercent,
  type BusinessDashboard,
  type BusinessTrend,
} from "@aurevia/shared";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSignature,
  IndianRupee,
  Plus,
  Search,
  UsersRound,
  Wallet,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";

import { CreatorCard } from "@/components/creators/creator-card";
import { StatTile } from "@/components/dashboard/stat-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessDashboard } from "@/lib/api/business";
import { useBusinessProfile } from "@/lib/api/business-profile";
import { cn } from "@/lib/utils";

import { businessDashboardCopy as copy, businessPendingActionLabel } from "./copy";

import type { Route } from "next";

// Recharts is only needed for this one card; keep it out of the shell's first load.
const SpendChart = dynamic(
  () => import("@/components/dashboard/spend-chart").then((m) => m.SpendChart),
  { ssr: false, loading: () => <Skeleton className="h-56 w-full" /> },
);

/** Change vs the previous 30 days, or a plain count when there is no previous base. */
function trendProps(trend: BusinessTrend, fallback: (n: number) => string) {
  const change = trendPercent(trend);
  return change === null
    ? { detail: fallback(trend.current) }
    : { change, changeLabel: copy.vsPrevious };
}

export default function BusinessHomePage() {
  const { data, isLoading } = useBusinessDashboard();
  const { data: profile } = useBusinessProfile();

  if (isLoading || !data) return <HomeSkeleton />;

  const { stats, trends } = data;
  const neverPosted =
    stats.openJobs === 0 &&
    stats.activeContracts === 0 &&
    trends.jobsPosted.current + trends.jobsPosted.previous === 0;
  const cityName = profile?.city?.name ?? null;
  const findHref = (
    profile?.city ? `/business/creators?cityId=${profile.city.id}` : "/business/creators"
  ) as Route;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Hero data={data} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile
          href="/business/jobs"
          icon={Briefcase}
          tone="primary"
          label={copy.statOpenJobs}
          value={String(stats.openJobs)}
          {...trendProps(trends.jobsPosted, copy.postedIn30d)}
        />
        <StatTile
          href="/business/jobs"
          icon={ClipboardList}
          tone="accent"
          label={copy.statApplications}
          value={String(stats.applicationsToReview)}
          {...trendProps(trends.applicationsReceived, copy.receivedIn30d)}
        />
        <StatTile
          href="/business/contracts"
          icon={FileSignature}
          tone="primary"
          label={copy.statActiveContracts}
          value={String(stats.activeContracts)}
          {...trendProps(trends.contractsStarted, copy.startedIn30d)}
        />
        <StatTile
          href="/business/contracts"
          icon={UsersRound}
          tone="accent"
          label={copy.statCreatorsHired}
          value={String(stats.creatorsHired)}
          detail={copy.connections(stats.connections)}
        />
        <StatTile
          href="/business/payments"
          icon={Wallet}
          tone="success"
          label={copy.statSpendThisMonth}
          value={formatINR(stats.spendThisMonthPaise)}
          {...trendProps(trends.spendPaise, () =>
            copy.lifetime(formatINR(stats.lifetimeSpendPaise)),
          )}
        />
        <StatTile
          href="/business/payments"
          icon={IndianRupee}
          tone={stats.pendingPayments > 0 ? "warning" : "success"}
          label={copy.statPendingPayments}
          value={String(stats.pendingPayments)}
          detail={copy.paymentsDue(stats.pendingPayments)}
        />
      </div>

      {neverPosted ? <FirstJobCard /> : null}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>{copy.spendTitle}</CardTitle>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {copy.spendSubtitle} · {copy.lifetime(formatINR(stats.lifetimeSpendPaise))}
              </p>
            </div>
            <Link
              href="/business/payments"
              className="shrink-0 text-[13px] font-semibold text-primary hover:underline"
            >
              {copy.seePayments}
            </Link>
          </CardHeader>
          <CardContent>
            {data.spendByMonth.every((m) => m.spendPaise === 0) ? (
              <p className="py-14 text-center text-[13px] text-muted-foreground">
                {copy.spendEmpty}
              </p>
            ) : (
              <SpendChart months={data.spendByMonth} />
            )}
          </CardContent>
        </Card>
        <PendingActions data={data} />
      </div>

      <RecommendedCreators data={data} findHref={findHref} cityName={cityName} />

      <div className="grid gap-5 md:grid-cols-2">
        <RecentMessages data={data} />
        <RecentNotifications data={data} />
      </div>
    </div>
  );
}

function Hero({ data }: { data: BusinessDashboard }) {
  const live = data.status === "ACTIVE" && data.slug;
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-primary-border bg-linear-to-r from-primary-soft via-primary-soft/80 to-accent-soft/60 p-5 sm:p-7 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-text-secondary">
          {format(new Date(), "EEEE, d MMMM")}
        </p>
        <h1 className="mt-1 flex flex-wrap items-center gap-2 font-display text-[26px] leading-8 font-bold text-foreground sm:text-[30px]">
          {copy.greeting(data.businessName)}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
          <Badge variant="neutral">
            {data.accountType === "AGENCY" ? copy.agency : copy.business}
          </Badge>
          {data.verificationStatus === "VERIFIED" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-0.5 text-[12px] font-semibold text-primary">
              <BadgeCheck className="size-4" aria-hidden="true" />
              {copy.verified}
            </span>
          ) : data.verificationStatus === "PENDING" ? (
            <Badge variant="neutral">{copy.verificationPending}</Badge>
          ) : null}
          {live ? (
            <Link
              href={`/b/${data.slug}` as Route}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              {copy.viewPublicProfile}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl bg-card/80 p-4 backdrop-blur md:w-72">
        <p className="text-[13px] font-semibold text-foreground">
          {copy.completion(data.completionPercent)}
        </p>
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={data.completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={copy.completion(data.completionPercent)}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-700 motion-reduce:transition-none"
            style={{ width: `${data.completionPercent}%` }}
          />
        </div>
        {data.completionPercent < 100 ? (
          <Link
            href="/business/profile"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            {copy.completeProfile}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function FirstJobCard() {
  return (
    <section className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-primary-border bg-card p-5 sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
        <Briefcase className="size-5 text-primary" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-semibold text-foreground">{copy.firstJobTitle}</h2>
        <p className="text-[13px] text-muted-foreground">{copy.firstJobBody}</p>
      </div>
      <Button asChild>
        <Link href="/business/jobs/new">
          <Plus aria-hidden="true" />
          {copy.firstJobCta}
        </Link>
      </Button>
    </section>
  );
}

function PendingActions({ data }: { data: BusinessDashboard }) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center gap-2">
        <Bell className="size-4 text-primary" aria-hidden="true" />
        <CardTitle>{copy.pendingTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {data.pendingActions.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">{copy.pendingEmpty}</p>
        ) : (
          data.pendingActions.map((action, index) => (
            <Link
              key={`${action.kind}-${index}`}
              href={action.link as Route}
              className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition-colors duration-150 hover:bg-muted"
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-foreground">
                  {businessPendingActionLabel[action.kind] ?? action.kind}
                </span>
                <span className="block truncate text-[12px] text-muted-foreground">
                  {action.title}
                  {action.dueAt
                    ? ` · ${formatDistanceToNowStrict(new Date(action.dueAt), { addSuffix: true })}`
                    : ""}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function RecommendedCreators({
  data,
  findHref,
  cityName,
}: {
  data: BusinessDashboard;
  findHref: Route;
  cityName: string | null;
}) {
  const track = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };
  const creators = data.recommendedCreators;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>{copy.recommendedTitle}</CardTitle>
          <p className="mt-1 text-[13px] text-muted-foreground">{copy.recommendedSubtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {creators.length > 1 ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label={copy.scrollPrev}
                onClick={() => scroll(-1)}
                className="hidden sm:inline-flex"
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={copy.scrollNext}
                onClick={() => scroll(1)}
                className="hidden sm:inline-flex"
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </>
          ) : null}
          <Link
            href={findHref}
            className="ml-1 text-[13px] font-semibold text-primary hover:underline"
          >
            {copy.browseAll}
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {creators.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-[13px] text-muted-foreground">{copy.recommendedEmpty}</p>
            <Button asChild variant="secondary">
              <Link href={findHref}>
                <Search aria-hidden="true" />
                {copy.findInCity(cityName)}
              </Link>
            </Button>
          </div>
        ) : (
          <ul
            ref={track}
            className="-mx-1 flex snap-x snap-mandatory [scrollbar-width:thin] gap-3 overflow-x-auto px-1 pb-2"
          >
            {creators.map((creator) => (
              <li
                key={creator.id}
                className="w-[78%] shrink-0 snap-start sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)]"
              >
                <CreatorCard creator={creator} className="h-full" />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RecentMessages({ data }: { data: BusinessDashboard }) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{copy.messagesTitle}</CardTitle>
        <Link
          href="/business/messages"
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          {copy.viewAll}
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {data.recentMessages.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{copy.messagesEmpty}</p>
        ) : (
          data.recentMessages.map((conversation) => (
            <Link
              key={conversation.id}
              href={`/business/messages?c=${conversation.id}` as Route}
              className="flex items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-muted"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[14px] font-bold text-primary-soft-foreground">
                {conversation.counterpart.name.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-foreground">
                  {conversation.counterpart.name}
                </p>
                <p className="truncate text-[12px] text-muted-foreground">
                  {conversation.lastMessagePreview}
                </p>
              </div>
              {conversation.unreadCount > 0 ? (
                <Badge variant="primary" className="shrink-0">
                  {conversation.unreadCount}
                </Badge>
              ) : null}
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function RecentNotifications({ data }: { data: BusinessDashboard }) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{copy.notificationsTitle}</CardTitle>
        <Link
          href="/business/notifications"
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          {copy.viewAll}
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {data.recentNotifications.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{copy.notificationsEmpty}</p>
        ) : (
          data.recentNotifications.map((notification) => {
            const inner = (
              <>
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    notification.readAt ? "bg-border" : "bg-primary",
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-foreground">
                    {notification.title}
                  </span>
                  <span className="block text-[12px] text-muted-foreground">
                    {formatDistanceToNowStrict(new Date(notification.createdAt), {
                      addSuffix: true,
                    })}
                  </span>
                </span>
              </>
            );
            return notification.link ? (
              <Link
                key={notification.id}
                href={notification.link}
                className="flex items-start gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-muted"
              >
                {inner}
              </Link>
            ) : (
              <div key={notification.id} className="flex items-start gap-3 rounded-xl p-2">
                {inner}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Skeleton className="h-36 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
