"use client";

import { formatFollowers, type PublicWorkItem } from "@aurevia/shared";
import { format } from "date-fns";
import { Heart, ImageOff, Megaphone, Play, Star } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { env } from "@/config/env";
import { cn } from "@/lib/utils";

import { workCopy } from "./copy";
import { SectionHeading } from "./section-heading";
import { platformLabel } from "./section-social";

import type { SectionProps } from "./sections";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

/** Filter groups: kind buckets first, then the creator's own categories. */
type Filter =
  | { kind: "all" }
  | { kind: "bucket"; bucket: "image" | "video" | "campaign" }
  | { kind: "category"; category: string };

const bucketOf = (item: PublicWorkItem): "image" | "video" | "campaign" =>
  item.kind === "IMAGE" ? "image" : item.kind === "CAMPAIGN" ? "campaign" : "video";

/**
 * Featured work first (up to 3, large), then a filterable grid. Images open a lightbox;
 * link kinds render as link cards ("Watch on Instagram"); campaigns as brand cards.
 */
export function WorkSection({ profile }: SectionProps) {
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [lightbox, setLightbox] = useState<PublicWorkItem | null>(null);

  const featured = profile.work.filter((w) => w.isFeatured).slice(0, 3);
  const categories = useMemo(
    () => [...new Set(profile.work.map((w) => w.category).filter((c): c is string => Boolean(c)))],
    [profile.work],
  );
  const buckets = useMemo(() => new Set(profile.work.map(bucketOf)), [profile.work]);

  const grid = profile.work.filter((item) => {
    if (filter.kind === "all") return true;
    if (filter.kind === "bucket") return bucketOf(item) === filter.bucket;
    return item.category === filter.category;
  });

  const filters: { key: string; label: string; value: Filter }[] = [
    { key: "all", label: workCopy.filterAll, value: { kind: "all" } },
    ...(["image", "video", "campaign"] as const)
      .filter((bucket) => buckets.has(bucket))
      .map((bucket) => ({
        key: bucket,
        label: workCopy.buckets[bucket],
        value: { kind: "bucket", bucket } satisfies Filter,
      })),
    ...categories.map((category) => ({
      key: `cat:${category}`,
      label: category,
      value: { kind: "category", category } satisfies Filter,
    })),
  ];
  const activeKey =
    filter.kind === "all"
      ? "all"
      : filter.kind === "bucket"
        ? filter.bucket
        : `cat:${filter.category}`;

  return (
    <div>
      <SectionHeading sectionKey="work" aside={workCopy.count(profile.work.length)}>
        {workCopy.title}
      </SectionHeading>

      {featured.length ? (
        <div
          className={cn("mt-5 grid gap-4", featured.length > 1 && "sm:grid-cols-2 lg:grid-cols-3")}
        >
          {featured.map((item, index) => (
            <WorkCard key={`f-${index}`} item={item} featured onOpen={setLightbox} />
          ))}
        </div>
      ) : null}

      {filters.length > 2 ? (
        <div
          className="mt-6 flex flex-wrap gap-1.5"
          role="group"
          aria-label={workCopy.filtersLabel}
        >
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={activeKey === f.key}
              onClick={() => setFilter(f.value)}
              className={cn(
                "min-h-9 rounded-pill border px-3.5 text-[13px] font-semibold transition",
                activeKey === f.key
                  ? "border-transparent bg-linear-to-r from-accent-500 via-violet-500 to-coral-500 text-white shadow-sm"
                  : "border-border bg-card text-text-secondary hover:border-accent-300 hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {grid.map((item, index) => (
          <li key={index}>
            <WorkCard item={item} onOpen={setLightbox} />
          </li>
        ))}
      </ul>
      {grid.length === 0 ? (
        <p className="mt-5 rounded-xl bg-muted px-4 py-6 text-center text-[13px] text-muted-foreground">
          {workCopy.filterEmpty}
        </p>
      ) : null}

      <Dialog open={lightbox !== null} onOpenChange={(open) => !open && setLightbox(null)}>
        <DialogContent title={lightbox?.title ?? workCopy.title} className="max-w-3xl p-3">
          {lightbox?.imageUrl ? (
            <div className="relative mt-2 max-h-[75vh] w-full overflow-hidden rounded-lg">
              {/* Full-size view: plain img keeps the natural aspect without a fixed box. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title ?? ""}
                className="mx-auto max-h-[75vh] w-auto"
              />
            </div>
          ) : null}
          {lightbox ? <WorkMeta item={lightbox} className="mt-3 px-1 pb-1" /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WorkCard({
  item,
  featured = false,
  onOpen,
}: {
  item: PublicWorkItem;
  featured?: boolean;
  onOpen: (item: PublicWorkItem) => void;
}) {
  const thumb = item.kind === "IMAGE" ? (item.thumbUrl ?? item.imageUrl) : item.thumbUrl;
  const isLink = item.kind !== "IMAGE" && Boolean(item.url);

  const media = (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-muted ring-1 ring-border transition duration-300 group-hover:shadow-[0_22px_40px_-24px_rgb(79_70_229/0.55)] group-hover:ring-2 group-hover:ring-accent-400/60",
        featured ? "aspect-[4/3]" : "aspect-square",
      )}
    >
      {thumb ? (
        <Image
          src={thumb}
          alt=""
          fill
          unoptimized={unoptimized}
          sizes={featured ? "(max-width: 640px) 100vw, 33vw" : "(max-width: 640px) 50vw, 25vw"}
          className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : item.kind === "CAMPAIGN" ? (
        <span className="flex size-full items-center justify-center bg-linear-to-br from-amber-100 to-pink-100 dark:from-amber-500/20 dark:to-pink-500/20">
          <Megaphone className="size-8 text-coral-600" aria-hidden="true" />
        </span>
      ) : (
        <span className="relative flex size-full items-center justify-center bg-linear-to-br from-[#312e81] via-[#4f46e5] to-[#be185d]">
          <span className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.4)_1px,transparent_1px)] bg-size-[16px_16px] opacity-40" />
          {!isLink ? (
            <ImageOff className="relative size-7 text-white/70" aria-hidden="true" />
          ) : null}
        </span>
      )}
      {isLink ? (
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 transition-colors group-hover:bg-slate-950/35">
          <span className="flex size-12 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg transition-transform group-hover:scale-110">
            <Play className="ml-0.5 size-5" aria-hidden="true" />
          </span>
        </span>
      ) : null}
      {item.isFeatured && featured ? (
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-pill bg-linear-to-r from-accent-500 to-coral-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
          <Star className="size-3" aria-hidden="true" /> {workCopy.featured}
        </span>
      ) : null}
    </div>
  );

  const body = (
    <>
      {media}
      <WorkMeta item={item} className="mt-2" compact={!featured} />
    </>
  );

  if (isLink && item.url) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        aria-label={
          item.platform
            ? workCopy.watchOn(platformLabel(item.platform))
            : (item.title ?? workCopy.title)
        }
        className="group block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {body}
      </a>
    );
  }
  if (item.kind === "IMAGE" && item.imageUrl) {
    return (
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={workCopy.openImage(item.title)}
        className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {body}
      </button>
    );
  }
  return <div className="group">{body}</div>;
}

function WorkMeta({
  item,
  className,
  compact = false,
}: {
  item: PublicWorkItem;
  className?: string;
  compact?: boolean;
}) {
  const metrics = item.metrics;
  return (
    <div className={className}>
      <p
        className={cn(
          "truncate font-semibold text-foreground",
          compact ? "text-[13px]" : "text-[14px]",
        )}
      >
        {item.title ?? workCopy.untitled}
      </p>
      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
        {item.brandName ? (
          <span className="font-medium text-text-secondary">{item.brandName}</span>
        ) : null}
        {item.platform ? <span>{platformLabel(item.platform)}</span> : null}
        {metrics?.views ? (
          <span className="inline-flex items-center gap-0.5">
            <Play className="size-3" aria-hidden="true" />
            {formatFollowers(metrics.views)}
          </span>
        ) : null}
        {metrics?.likes ? (
          <span className="inline-flex items-center gap-0.5">
            <Heart className="size-3" aria-hidden="true" />
            {formatFollowers(metrics.likes)}
          </span>
        ) : null}
        {item.publishedAt ? (
          <span>{format(new Date(`${item.publishedAt}T00:00:00`), "MMM yyyy")}</span>
        ) : null}
      </p>
    </div>
  );
}
