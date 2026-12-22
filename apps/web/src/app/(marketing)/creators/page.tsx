import {
  apiPath,
  formatFollowers,
  formatINR,
  type PageMeta,
  type PublicCreatorListItem,
} from "@aurevia/shared";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Flame,
  MapPin,
  Search,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CreatorsHero } from "@/components/creators/creators-hero";
import { AccentTitle } from "@/components/landing/accent-title";
import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Discover creators",
  description:
    "Meet local creators, explore their work, and find the right voice for your next campaign.",
};

type DirectoryResponse = { success: true; data: PublicCreatorListItem[]; meta: PageMeta };
type Filters = { q: string; city: string; sort: "popular" | "newest"; page: number };

async function getCreators(filters: Filters, limit = 12): Promise<DirectoryResponse | null> {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(limit),
    sort: filters.sort,
  });
  if (filters.q) params.set("q", filters.q);
  if (filters.city) params.set("city", filters.city);
  try {
    const response = await fetch(
      `${serverEnv.API_INTERNAL_URL}${apiPath("/public/creators")}?${params}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    return response.ok ? ((await response.json()) as DirectoryResponse) : null;
  } catch {
    return null;
  }
}

function directoryHref(filters: Filters, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.city) params.set("city", filters.city);
  if (filters.sort !== "popular") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/creators${query ? `?${query}` : ""}#explore`;
}

export default async function CreatorsPage({ searchParams }: PageProps<"/creators">) {
  const raw = await searchParams;
  const first = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");
  const filters: Filters = {
    q: first(raw.q).trim().slice(0, 100),
    city: first(raw.city).trim().slice(0, 80),
    sort: raw.sort === "newest" ? "newest" : "popular",
    page: Math.max(1, Math.min(1000, Number.parseInt(first(raw.page), 10) || 1)),
  };
  // The spotlight is independent of the filters: the most-followed creators with a photo.
  const [result, popular] = await Promise.all([
    getCreators(filters),
    filters.page === 1 && !filters.q && !filters.city
      ? getCreators({ q: "", city: "", sort: "popular", page: 1 }, 40)
      : Promise.resolve(null),
  ]);
  const creators = result?.data ?? [];
  // The spotlight cycles through creators with photos; unfiltered page 1 lists the rest below.
  const spotlight = (popular?.data ?? []).filter((creator) => creator.avatarUrl).slice(0, 6);
  const remaining = creators;
  const hasFilters = Boolean(filters.q || filters.city);
  // City suggestions for the filter: every city seen in this page and the spotlight pool.
  const cities = [
    ...new Set(
      [...creators, ...(popular?.data ?? [])]
        .map((creator) => creator.city)
        .filter((city): city is string => Boolean(city)),
    ),
  ].sort();

  return (
    <main className="flex-1 bg-background">
      <CreatorsHero spotlight={spotlight} total={result?.meta.total ?? 0} />

      <section
        id="explore"
        aria-labelledby="explore-title"
        className="mx-auto max-w-400 scroll-mt-24 px-4 py-12 sm:py-16 lg:w-[92%] lg:px-0"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 rounded-pill border border-primary-border bg-card px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-primary uppercase shadow-sm">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-linear-to-r from-accent-500 to-coral-500"
              />
              Explore the community
            </p>
            <h2
              id="explore-title"
              className="mt-3 font-display text-3xl font-extrabold tracking-[-0.02em] text-foreground sm:text-[44px] sm:leading-[52px]"
            >
              <AccentTitle text="Creators worth meeting" accent="worth meeting" />
            </h2>
          </div>
          {result ? (
            <p className="inline-flex items-center gap-2.5 rounded-pill border border-border bg-card py-1.5 pr-4 pl-1.5 text-sm text-text-secondary shadow-sm">
              <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-br from-accent-500 to-coral-500 text-white">
                <UsersRound className="size-3.5" aria-hidden="true" />
              </span>
              <span>
                <span className="font-display font-bold text-foreground tabular-nums">
                  {result.meta.total}
                </span>{" "}
                {result.meta.total === 1 ? "creator" : "creators"}
                {hasFilters ? " match" : " on Aurevia"}
              </span>
            </p>
          ) : null}
        </div>

        {/* Filter bar: gradient hairline frame around a card. */}
        <div className="mt-8 rounded-[1.4rem] bg-linear-to-r from-accent-500/40 via-violet-400/30 to-coral-400/40 p-px shadow-[0_18px_40px_-24px_rgb(79_70_229/0.45)]">
          <form
            action="/creators#explore"
            method="get"
            className="grid gap-3 rounded-[calc(1.4rem-1px)] bg-card p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)_auto_auto]"
          >
            <label className="group relative block">
              <span className="sr-only">Search creators</span>
              <span className="pointer-events-none absolute top-1/2 left-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-white/10 dark:text-accent-300">
                <Search className="size-4" aria-hidden="true" />
              </span>
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Name, niche, or keyword"
                maxLength={100}
                className="h-12 w-full rounded-xl border border-border bg-background pr-4 pl-12 text-sm text-foreground transition outline-none placeholder:text-muted-foreground hover:border-accent-300 focus-visible:border-accent-400 focus-visible:ring-4 focus-visible:ring-accent-500/15"
              />
            </label>
            <label className="relative block">
              <span className="sr-only">City</span>
              <span className="pointer-events-none absolute top-1/2 left-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg bg-coral-500/10 text-coral-600">
                <MapPin className="size-4" aria-hidden="true" />
              </span>
              <input
                name="city"
                list="creator-cities"
                defaultValue={filters.city}
                placeholder="Any city"
                maxLength={80}
                autoComplete="off"
                className="h-12 w-full rounded-xl border border-border bg-background pr-4 pl-12 text-sm text-foreground transition outline-none placeholder:text-muted-foreground hover:border-accent-300 focus-visible:border-accent-400 focus-visible:ring-4 focus-visible:ring-accent-500/15"
              />
              <datalist id="creator-cities">
                {cities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </label>
            <fieldset className="flex h-12 items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
              <legend className="sr-only">Sort creators</legend>
              {SORTS.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className="flex h-full flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition select-none hover:text-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    name="sort"
                    value={value}
                    defaultChecked={filters.sort === value}
                    className="sr-only"
                  />
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </label>
              ))}
            </fieldset>
            <button
              type="submit"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 px-6 text-sm font-semibold text-white shadow-[0_12px_26px_-12px_rgb(124_58_237/0.8)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-12px_rgb(124_58_237/0.9)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Search className="size-4" aria-hidden="true" />
              Find creators
            </button>
          </form>
        </div>

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters:
            </span>
            {filters.q ? (
              <FilterChip
                label={`“${filters.q}”`}
                href={directoryHref({ ...filters, q: "" }, 1)}
                removeLabel={`Remove search ${filters.q}`}
              />
            ) : null}
            {filters.city ? (
              <FilterChip
                label={filters.city}
                href={directoryHref({ ...filters, city: "" }, 1)}
                removeLabel={`Remove city ${filters.city}`}
              />
            ) : null}
            <Link
              href="/creators#explore"
              className="ml-1 font-semibold text-primary underline-offset-4 hover:underline"
            >
              Clear all
            </Link>
          </div>
        ) : null}

        {!result ? (
          <div className="mt-10 rounded-2xl border border-border bg-card px-6 py-16 text-center">
            <h3 className="font-display text-xl font-bold text-foreground">
              Creators are temporarily unavailable
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">Please try again shortly.</p>
          </div>
        ) : creators.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card px-6 py-16 text-center">
            <Search className="mx-auto size-8 text-primary" aria-hidden="true" />
            <h3 className="mt-4 font-display text-xl font-bold text-foreground">
              No creators found
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Try another city or a broader search.
            </p>
            <Link
              href="/creators#explore"
              className="mt-5 inline-flex text-sm font-semibold text-primary underline underline-offset-4"
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {remaining.map((creator) => (
                <CreatorCard key={creator.username} creator={creator} />
              ))}
            </div>
            {result.meta.totalPages > 1 ? (
              <nav
                aria-label="Creator pages"
                className="mt-10 flex items-center justify-center gap-4 text-sm"
              >
                {filters.page > 1 ? (
                  <Link
                    href={directoryHref(filters, filters.page - 1)}
                    className="rounded-xl border border-border bg-card px-5 py-3 font-semibold text-foreground hover:border-primary"
                  >
                    Previous
                  </Link>
                ) : null}
                <span className="text-muted-foreground">
                  Page {filters.page} of {result.meta.totalPages}
                </span>
                {filters.page < result.meta.totalPages ? (
                  <Link
                    href={directoryHref(filters, filters.page + 1)}
                    className="rounded-xl border border-border bg-card px-5 py-3 font-semibold text-foreground hover:border-primary"
                  >
                    Next
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}

const SORTS = [
  { value: "popular", label: "Most followed", icon: Flame },
  { value: "newest", label: "Newest", icon: Clock },
] as const;

function FilterChip({
  label,
  href,
  removeLabel,
}: {
  label: string;
  href: string;
  removeLabel: string;
}) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-pill border border-accent-200 bg-accent-50 pr-1 pl-3 font-medium text-accent-700 dark:border-white/10 dark:bg-white/5 dark:text-accent-300">
      {label}
      <Link
        href={href}
        aria-label={removeLabel}
        className="flex size-6 items-center justify-center rounded-full transition hover:bg-accent-100 dark:hover:bg-white/10"
      >
        <X className="size-3.5" aria-hidden="true" />
      </Link>
    </span>
  );
}

const PLATFORM_LABELS: Record<string, string> = {
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  FACEBOOK: "Facebook",
  MOJ: "Moj",
  JOSH: "Josh",
  LINKEDIN: "LinkedIn",
  X: "X",
  SNAPCHAT: "Snapchat",
  OTHER: "Other",
};

function platformLabel(platform: string) {
  return PLATFORM_LABELS[platform] ?? platform;
}

function CreatorCard({ creator }: { creator: PublicCreatorListItem }) {
  const href = `/c/${creator.username}`;
  const tags = [...creator.types, ...creator.categories].slice(0, 3);
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary-border hover:shadow-xl hover:shadow-primary/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {/* Cover */}
      <div className="relative aspect-[16/9] overflow-hidden bg-primary-soft">
        {creator.coverUrl ? (
          <Image
            src={creator.coverUrl}
            alt=""
            fill
            unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <div
            aria-hidden="true"
            className="size-full bg-linear-to-br from-primary/70 via-primary/40 to-accent/60"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-slate-950/55 via-transparent to-transparent"
        />

        {creator.city ? (
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 text-xs font-semibold text-white drop-shadow">
            <MapPin className="size-3.5" aria-hidden="true" />
            {creator.city}
          </span>
        ) : null}
      </div>

      <div className="relative flex flex-1 flex-col px-5 pb-5">
        {/* Avatar overlapping the cover */}
        <div className="-mt-10 flex items-end justify-between gap-3">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-primary-soft ring-4 ring-card">
            {creator.avatarUrl ? (
              <Image
                src={creator.avatarUrl}
                alt=""
                fill
                unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-full items-center justify-center bg-linear-to-br from-primary to-accent font-display text-3xl font-bold text-primary-foreground"
              >
                {creator.displayName.slice(0, 1)}
              </span>
            )}
          </div>
          {creator.isVerified ? (
            <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary-soft-foreground">
              <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-display text-xl leading-tight font-bold text-foreground">
          {/* The stretched link makes the whole card clickable. */}
          <Link
            href={href}
            className="after:absolute after:inset-0 after:rounded-[1.75rem] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {creator.displayName}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">@{creator.username}</p>

        <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-text-secondary">
          {creator.bio ?? "Explore this creator's work, audience, and collaborations."}
        </p>

        {tags.length ? (
          <ul className="mt-4 mb-5 flex flex-wrap gap-1.5" aria-label="Niches">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-text-secondary"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        {/* Stats strip */}
        <dl className="mt-auto grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-background/60 text-center">
          <div className="px-2 py-3">
            <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Reach
            </dt>
            <dd className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums">
              {formatFollowers(creator.totalFollowers)}
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Platforms
            </dt>
            <dd
              className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums"
              title={creator.platforms.map(platformLabel).join(", ")}
            >
              {creator.platforms.length}
              <span className="sr-only">: {creator.platforms.map(platformLabel).join(", ")}</span>
            </dd>
          </div>
          <div className="px-2 py-3">
            <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              From
            </dt>
            <dd className="mt-0.5 truncate font-display text-base font-bold text-foreground tabular-nums">
              {creator.startingPricePaise === null
                ? "Ask"
                : formatINR(creator.startingPricePaise).replace(/\.00$/, "")}
            </dd>
          </div>
        </dl>

        {creator.platforms.length ? (
          <p className="mt-3 truncate text-xs text-muted-foreground" aria-hidden="true">
            {creator.platforms.map(platformLabel).join(" · ")}
          </p>
        ) : null}

        <span
          aria-hidden="true"
          className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition group-hover:bg-primary group-hover:text-primary-foreground"
        >
          View profile
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}
