import {
  apiPath,
  formatFollowers,
  formatINR,
  type PageMeta,
  type PublicCreatorListItem,
} from "@aurevia/shared";
import { ArrowRight, BadgeCheck, MapPin, Search, Sparkles, UsersRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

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

async function getCreators(filters: Filters): Promise<DirectoryResponse | null> {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: "12",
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
  return `/creators${query ? `?${query}` : ""}`;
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
  const result = await getCreators(filters);
  const creators = result?.data ?? [];
  const featured = filters.page === 1 && !filters.q && !filters.city ? creators[0] : undefined;
  const remaining = featured ? creators.slice(1) : creators;
  const faces = creators.filter((creator) => creator.avatarUrl).slice(0, 5);

  return (
    <main className="flex-1 bg-background">
      <section className="relative isolate overflow-hidden border-b border-border bg-primary-soft px-4 py-14 sm:py-20 lg:px-8 lg:py-24">
        <div
          aria-hidden="true"
          className="absolute -top-48 right-[-8%] -z-10 size-[550px] rounded-full bg-primary/15 blur-3xl"
        />
        <div className="mx-auto grid max-w-320 items-center gap-10 lg:grid-cols-[1fr_0.82fr] lg:gap-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-border bg-card/80 px-3 py-1.5 text-xs font-bold tracking-[0.12em] text-primary-soft-foreground uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" /> The creator collective
            </span>
            <h1 className="mt-6 max-w-2xl font-display text-[clamp(2.75rem,5.3vw,5.5rem)] leading-[1.02] font-bold tracking-tight text-foreground">
              Find a voice that <span className="text-primary">feels like your brand.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-text-secondary sm:text-lg">
              Discover local storytellers, makers, and tastemakers. A great collaboration starts
              with the right person.
            </p>
            <a
              href="#explore"
              className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Explore creators <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            {faces.length ? (
              <div className="mt-8 flex items-center gap-3">
                <div className="flex -space-x-3">
                  {faces.map((creator) => (
                    <span
                      key={creator.username}
                      className="relative size-11 overflow-hidden rounded-full bg-primary-soft ring-2 ring-background"
                    >
                      <Image
                        src={creator.avatarUrl ?? ""}
                        alt=""
                        fill
                        unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
                        sizes="44px"
                        className="object-cover"
                      />
                    </span>
                  ))}
                </div>
                <p className="text-sm text-text-secondary">
                  <span className="font-bold text-foreground">{result?.meta.total}</span> creators
                  ready to collaborate
                </p>
              </div>
            ) : null}
          </div>
          {featured ? (
            <Link
              href={`/c/${featured.username}`}
              className="group relative block overflow-hidden rounded-[2rem] bg-primary shadow-2xl shadow-primary/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <div className="relative aspect-[4/3] sm:aspect-[5/4]">
                <CreatorImage creator={featured} priority />
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/15 to-transparent" />
                <span className="absolute top-5 left-5 rounded-full border border-white/30 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-900 backdrop-blur">
                  Creator spotlight
                </span>
                <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                  <p className="text-sm font-medium text-white/80">
                    {featured.types[0] ?? featured.categories[0] ?? "Creator"}
                    {featured.city ? ` · ${featured.city}` : ""}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <h2 className="font-display text-3xl font-bold sm:text-4xl">
                      {featured.displayName}
                    </h2>
                    <ArrowRight
                      className="size-6 shrink-0 transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </Link>
          ) : (
            <div className="relative hidden aspect-[5/4] items-center justify-center overflow-hidden rounded-[2rem] bg-linear-to-br from-indigo-500 via-violet-500 to-orange-400 text-white lg:flex">
              <Sparkles className="size-28 opacity-70" aria-hidden="true" />
              <span className="absolute bottom-8 left-8 font-display text-3xl font-bold">
                Good stories start here.
              </span>
            </div>
          )}
        </div>
      </section>

      <section
        id="explore"
        aria-labelledby="explore-title"
        className="mx-auto max-w-320 px-4 py-12 sm:py-16 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.15em] text-primary uppercase">
              Explore the community
            </p>
            <h2
              id="explore-title"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Creators worth meeting
            </h2>
          </div>
          {result ? (
            <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <UsersRound className="size-4" aria-hidden="true" /> {result.meta.total}{" "}
              {result.meta.total === 1 ? "creator" : "creators"}
            </p>
          ) : null}
        </div>

        <form
          action="/creators"
          method="get"
          className="mt-8 grid gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_160px_auto] sm:p-4"
        >
          <label className="relative block">
            <span className="sr-only">Search creators</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Name, niche, or keyword"
              maxLength={100}
              className="h-12 w-full rounded-xl border border-border bg-background pr-4 pl-11 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="relative block">
            <span className="sr-only">City</span>
            <MapPin
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              name="city"
              defaultValue={filters.city}
              placeholder="City"
              maxLength={80}
              className="h-12 w-full rounded-xl border border-border bg-background pr-4 pl-11 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="block">
            <span className="sr-only">Sort creators</span>
            <select
              name="sort"
              defaultValue={filters.sort}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="popular">Most followed</option>
              <option value="newest">Newest</option>
            </select>
          </label>
          <button
            type="submit"
            className="h-12 rounded-xl bg-foreground px-6 text-sm font-semibold text-background transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Find creators
          </button>
        </form>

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
              href="/creators"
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

function CreatorImage({
  creator,
  priority = false,
}: {
  creator: PublicCreatorListItem;
  priority?: boolean;
}) {
  const src = creator.avatarUrl ?? creator.coverUrl;
  return src ? (
    <Image
      src={src}
      alt=""
      fill
      unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
      className="object-cover transition-transform duration-500 group-hover:scale-105"
      priority={priority}
    />
  ) : (
    <div
      className="flex size-full items-center justify-center bg-linear-to-br from-indigo-400 via-violet-500 to-orange-300 font-display text-7xl font-bold text-white/80"
      aria-hidden="true"
    >
      {creator.displayName.slice(0, 1)}
    </div>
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
