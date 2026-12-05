"use client";

import { type CreatorDashboard, formatFollowers, formatINR } from "@aurevia/shared";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Briefcase,
  Eye,
  MapPin,
  MessageCircle,
  TrendingDown,
  TrendingUp,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { JobCard } from "@/components/jobs/job-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/config/env";
import { useCreatorDashboard } from "@/lib/api/dashboard";
import { usePortfolioScore } from "@/lib/api/portfolio";
import { cn } from "@/lib/utils";

import { homeCopy, pendingActionLabel } from "./copy";

import type { Route } from "next";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/** Where a missing-profile section is fixed. */
const SECTION_HREF: Record<string, Route> = {
  payout: "/creator/earnings",
  verification: "/creator/verification",
};

export default function CreatorHomePage() {
  const { data, isLoading } = useCreatorDashboard();

  if (isLoading || !data) return <HomeSkeleton />;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Hero data={data} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          href="/creator/work"
          icon={UsersRound}
          tone="primary"
          label={homeCopy.statClients}
          value={String(data.stats.clientsCount)}
          change={data.stats.clientsChangePercent}
          changeLabel={homeCopy.newThisMonth}
        />
        <StatTile
          href="/creator/work"
          icon={Briefcase}
          tone="primary"
          label={homeCopy.statProjects}
          value={String(data.stats.projects.total)}
          detail={homeCopy.projectsDetail(
            data.stats.projects.active,
            data.stats.projects.completed,
          )}
        />
        <StatTile
          href="/creator/earnings"
          icon={Wallet}
          tone="success"
          label={homeCopy.statPaidThisMonth}
          value={formatINR(data.stats.earningsThisMonthPaise)}
          detail={homeCopy.pendingDetail(formatINR(data.stats.pendingPaise))}
        />
        <StatTile
          href="/creator/profile"
          icon={Eye}
          tone="accent"
          label={homeCopy.statViews}
          value={String(data.stats.profileViews30d)}
          change={data.stats.profileViewsChangePercent}
          changeLabel={homeCopy.vsPrevious}
          sparkline={data.viewsSeries}
        />
        <StatTile
          href="/creator/messages"
          icon={MessageCircle}
          tone="primary"
          label={homeCopy.statMessages}
          value={String(data.stats.unreadMessages)}
          detail={homeCopy.messagesDetail(data.stats.unreadNotifications)}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <EarningsChart data={data} />
        <PendingActions data={data} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{homeCopy.jobsForYouTitle}</CardTitle>
          <Link
            href="/creator/jobs"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            {homeCopy.browseAll}
          </Link>
        </CardHeader>
        <CardContent>
          {data.jobsForYou.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{homeCopy.jobsForYouEmpty}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.jobsForYou.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{homeCopy.messagesTitle}</CardTitle>
            <Link
              href="/creator/messages"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              {homeCopy.viewAll}
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {data.recentMessages.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">{homeCopy.messagesEmpty}</p>
            ) : (
              data.recentMessages.map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/creator/messages?c=${conversation.id}` as Route}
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{homeCopy.notificationsTitle}</CardTitle>
            <Link
              href="/creator/notifications"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              {homeCopy.viewAll}
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {data.recentNotifications.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">{homeCopy.notificationsEmpty}</p>
            ) : (
              data.recentNotifications.map((notification) => (
                <div key={notification.id} className="flex items-start gap-3 rounded-xl p-2">
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      notification.readAt ? "bg-border" : "bg-primary",
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-foreground">{notification.title}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {formatDistanceToNowStrict(new Date(notification.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Hero({ data }: { data: CreatorDashboard }) {
  const { hero } = data;
  const nextHref = hero.nextStep
    ? (SECTION_HREF[hero.nextStep.section] ?? "/creator/profile")
    : null;
  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-primary-border bg-primary-soft">
      {hero.coverUrl ? (
        <Image
          src={hero.coverUrl}
          alt=""
          fill
          priority
          unoptimized={unoptimized}
          sizes="100vw"
          className="-z-10 scale-110 object-cover opacity-35 blur-2xl"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-r from-primary-soft via-primary-soft/80 to-accent-soft/60"
      />
      <div className="flex flex-col gap-6 p-5 sm:p-7 md:flex-row md:items-center">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-full bg-card ring-4 ring-card sm:size-28">
          {hero.avatarUrl ? (
            <Image
              src={hero.avatarUrl}
              alt=""
              fill
              priority
              unoptimized={unoptimized}
              sizes="112px"
              className="object-cover"
            />
          ) : (
            <span className="flex size-full items-center justify-center bg-primary font-display text-4xl font-bold text-primary-foreground">
              {(data.displayName ?? "?").slice(0, 1)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-text-secondary">
            {format(new Date(), "EEEE, d MMMM")}
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 font-display text-[26px] leading-8 font-bold text-foreground sm:text-[30px]">
            {homeCopy.greeting(data.displayName)}
            {data.verificationStatus === "VERIFIED" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold text-primary">
                <BadgeCheck className="size-4" aria-hidden="true" />
                {homeCopy.verified}
              </span>
            ) : null}
          </h1>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-text-secondary">
            {data.username ? <li>@{data.username}</li> : null}
            {hero.city ? (
              <li className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {hero.city}
              </li>
            ) : null}
            <li>{homeCopy.followers(formatFollowers(hero.totalFollowers))}</li>
            <li>{homeCopy.platforms(hero.platformsCount)}</li>
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            {data.username ? (
              <Link
                href={`/c/${data.username}` as Route}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
              >
                {homeCopy.viewPublicProfile}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
            <PortfolioLink />
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-card/80 p-4 backdrop-blur md:w-72">
          <CompletionRing percent={data.completionPercent} />
          <div className="min-w-0">
            {hero.nextStep && nextHref ? (
              <>
                <p className="text-[12px] font-medium text-muted-foreground">
                  {homeCopy.nextStepLabel}
                </p>
                <p className="text-[14px] font-semibold text-foreground">{hero.nextStep.label}</p>
                <Button asChild size="sm" className="mt-2">
                  <Link href={nextHref}>
                    {homeCopy.nextStepCta}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </>
            ) : (
              <p className="text-[14px] font-semibold text-foreground">{homeCopy.profileReady}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Portfolio · 72% complete" — straight into the editor. */
function PortfolioLink() {
  const { data: score } = usePortfolioScore();
  return (
    <Link
      href="/creator/portfolio"
      className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
    >
      {score ? homeCopy.portfolioLink(score.percent) : homeCopy.portfolioLinkBare}
      <ArrowRight className="size-3.5" aria-hidden="true" />
    </Link>
  );
}

function CompletionRing({ percent }: { percent: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      className="relative size-16 shrink-0"
      role="img"
      aria-label={homeCopy.completionRing(percent)}
    >
      <svg viewBox="0 0 64 64" className="size-full -rotate-90">
        <circle cx="32" cy="32" r={radius} strokeWidth="6" className="fill-none stroke-muted" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className="fill-none stroke-primary transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[14px] font-bold text-foreground tabular-nums">
        {percent}%
      </span>
    </div>
  );
}

const TONES = {
  primary: "bg-primary-soft text-primary-soft-foreground",
  success: "bg-success-soft text-success-soft-foreground",
  accent: "bg-accent-soft text-accent-soft-foreground",
} as const;

function StatTile({
  href,
  icon: Icon,
  tone,
  label,
  value,
  detail,
  change,
  changeLabel,
  sparkline,
  className,
}: {
  href: Route;
  icon: LucideIcon;
  tone: keyof typeof TONES;
  label: string;
  value: string;
  detail?: string;
  change?: number | null;
  changeLabel?: string;
  sparkline?: number[];
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary-border hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("flex size-9 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
        <ArrowRight
          className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>
      <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
      <p className="truncate font-display text-[24px] leading-7 font-bold text-foreground tabular-nums">
        {value}
      </p>
      {sparkline ? <Sparkline values={sparkline} /> : null}
      {change !== undefined && change !== null ? (
        <p
          className={cn(
            "flex items-center gap-1 text-[12px] font-medium",
            change >= 0 ? "text-success" : "text-destructive",
          )}
        >
          {change >= 0 ? (
            <TrendingUp className="size-3.5" aria-hidden="true" />
          ) : (
            <TrendingDown className="size-3.5" aria-hidden="true" />
          )}
          {change >= 0 ? "+" : "−"}
          {Math.abs(change)}%
          <span className="font-normal text-muted-foreground">{changeLabel}</span>
        </p>
      ) : detail ? (
        <p className="truncate text-[12px] text-muted-foreground">{detail}</p>
      ) : null}
    </Link>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const step = 100 / Math.max(1, values.length - 1);
  const points = values.map(
    (v, i) => `${(i * step).toFixed(2)},${(28 - (v / max) * 26).toFixed(2)}`,
  );
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polyline
        points={points.join(" ")}
        className="fill-none stroke-accent"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EarningsChart({ data }: { data: CreatorDashboard }) {
  const months = data.earningsByMonth;
  const max = Math.max(1, ...months.map((m) => m.paidPaise + m.pendingPaise));
  const empty = months.every((m) => m.paidPaise + m.pendingPaise === 0);
  return (
    <Card className="bg-success-soft/40">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{homeCopy.earningsTitle}</CardTitle>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {homeCopy.lifetime(formatINR(data.stats.lifetimeEarnedPaise))}
          </p>
        </div>
        <Link
          href="/creator/earnings"
          className="shrink-0 text-[13px] font-semibold text-primary hover:underline"
        >
          {homeCopy.seeEarnings}
        </Link>
      </CardHeader>
      <CardContent>
        {empty ? (
          <p className="py-10 text-center text-[13px] text-muted-foreground">
            {homeCopy.earningsEmpty}
          </p>
        ) : (
          <>
            <ol className="flex h-48 items-end gap-3 sm:gap-5">
              {months.map((m) => {
                const label = format(new Date(`${m.month}-01T00:00:00`), "MMM");
                return (
                  <li key={m.month} className="flex h-full flex-1 flex-col items-center gap-2">
                    <div
                      className="flex w-full max-w-12 flex-1 flex-col-reverse overflow-hidden rounded-lg bg-muted/60"
                      title={`${label}: ${formatINR(m.paidPaise)} paid, ${formatINR(m.pendingPaise)} pending`}
                    >
                      <span
                        className="w-full bg-success transition-[height] duration-700 motion-reduce:transition-none"
                        style={{ height: `${(m.paidPaise / max) * 100}%` }}
                      />
                      <span
                        className="w-full bg-warning"
                        style={{ height: `${(m.pendingPaise / max) * 100}%` }}
                      />
                    </div>
                    <span className="text-[12px] text-muted-foreground">{label}</span>
                    <span className="sr-only">
                      {formatINR(m.paidPaise)} {homeCopy.legendPaid}, {formatINR(m.pendingPaise)}{" "}
                      {homeCopy.legendPending}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex gap-4 text-[12px] text-text-secondary" aria-hidden="true">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-success" /> {homeCopy.legendPaid}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-warning" /> {homeCopy.legendPending}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PendingActions({ data }: { data: CreatorDashboard }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Bell className="size-4 text-primary" aria-hidden="true" />
        <CardTitle>{homeCopy.pendingActionsTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {data.pendingActions.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            {homeCopy.pendingEmpty}
          </p>
        ) : (
          data.pendingActions.map((action, index) => (
            <Link
              key={index}
              href={action.link as Route}
              className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition-colors duration-150 hover:bg-muted"
            >
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-foreground">
                  {pendingActionLabel[action.kind]}
                </span>
                {action.jobTitle ? (
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {action.jobTitle}
                    {action.dueAt
                      ? ` · ${formatDistanceToNowStrict(new Date(action.dueAt), { addSuffix: true })}`
                      : ""}
                  </span>
                ) : null}
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <Skeleton className="h-40 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
