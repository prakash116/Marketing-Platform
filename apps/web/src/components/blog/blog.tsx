import { ArrowRight, BookOpen, CalendarDays, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { asRoute } from "@/components/site-header/nav-config";
import { BRAND_NAME } from "@/config/brand";
import { cn } from "@/lib/utils";

import { POST_SLUGS, type PostSection, type PostSlug, blogCopy as copy } from "./copy";

const A = copy.article;

/** One cover per guide, named after its slug under public/images/blog. */
function cover(slug: PostSlug) {
  return `/images/blog/${slug}.webp`;
}

const INK: Record<PostSlug, { chip: string; band: string }> = {
  "whatsapp-broadcast-people-do-not-block": {
    chip: "bg-emerald-50 text-emerald-900 dark:bg-emerald-400/10 dark:text-emerald-200",
    band: "from-emerald-500 to-teal-600",
  },
  "google-business-profile-in-an-afternoon": {
    chip: "bg-sky-50 text-sky-900 dark:bg-sky-400/10 dark:text-sky-200",
    band: "from-sky-500 to-indigo-600",
  },
  "festive-calendar-for-a-small-shop": {
    chip: "bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200",
    band: "from-amber-500 to-orange-600",
  },
  "how-to-brief-a-local-creator": {
    chip: "bg-violet-50 text-violet-900 dark:bg-violet-400/10 dark:text-violet-200",
    band: "from-violet-500 to-fuchsia-600",
  },
};

export function formatPostDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function sectionId(slug: PostSlug, index: number) {
  return `${slug}-s${index + 1}`;
}

/** Newest first, by the date in the copy. */
export const POSTS_BY_DATE: readonly PostSlug[] = [...POST_SLUGS].sort((a, b) =>
  copy.posts[b].date.localeCompare(copy.posts[a].date),
);

export function postJsonLd(slug: PostSlug, origin: string) {
  const p = copy.posts[slug];
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.description,
    datePublished: p.date,
    url: `${origin}/blog/${slug}`,
    author: { "@type": "Organization", name: BRAND_NAME, url: origin },
    publisher: { "@type": "Organization", name: BRAND_NAME, url: origin },
    keywords: p.tags.join(", "),
  };
}

export function blogIndexJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: copy.index.metaTitle,
    description: copy.index.metaDescription,
    url: `${origin}/blog`,
    blogPost: POSTS_BY_DATE.map((slug) => ({
      "@type": "BlogPosting",
      headline: copy.posts[slug].title,
      url: `${origin}/blog/${slug}`,
    })),
  };
}

/** Magazine front: the newest guide large on the left, the rest as a list on the right. */
export function BlogIndex() {
  const [featured, ...rest] = POSTS_BY_DATE;
  if (!featured) return null;
  const f = copy.posts[featured];
  return (
    <>
      <section className="mx-auto max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
        <div className="max-w-3xl">
          <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-border bg-card px-3.5 text-[11px] font-bold tracking-[0.14em] text-text-secondary uppercase">
            <BookOpen className="size-3.5" aria-hidden="true" />
            {copy.index.hero.eyebrow}
          </span>
          <h1 className="mt-5 font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
            <AccentTitle text={copy.index.hero.title} accent={copy.index.hero.accent} />
          </h1>
          <p className="mt-6 text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
            {copy.index.hero.intro}
          </p>
        </div>
      </section>

      <section className="mx-auto mt-12 grid max-w-400 gap-10 px-4 lg:w-[92%] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14 lg:px-0">
        <Reveal variant="scale">
          <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {copy.index.featuredLabel}
          </p>
          <Link
            href={asRoute(`/blog/${featured}`)}
            className="group mt-3 block overflow-hidden rounded-3xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgb(15_23_42/0.45)] focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
          >
            <div className="relative h-56 sm:h-72">
              <Image
                src={cover(featured)}
                alt={f.coverAlt}
                fill
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="object-cover transition-transform duration-500 ease-expo group-hover:scale-[1.03]"
              />
              <p className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-6 pt-12 font-display text-[15px] font-semibold text-white/90">
                {f.tags.join(" · ")}
              </p>
            </div>
            <div className="p-7">
              <h2 className="font-display text-[28px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[34px] sm:leading-[42px]">
                <AccentTitle text={f.title} accent={f.accent} />
              </h2>
              <p className="mt-4 text-[16px] leading-7 text-text-secondary">{f.description}</p>
              <Meta date={f.date} minutes={f.readMinutes} className="mt-5" />
            </div>
          </Link>
        </Reveal>

        <div>
          <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {copy.index.latestLabel}
          </p>
          <Reveal
            group
            step={0.08}
            className="mt-3 flex flex-col divide-y divide-border border-y border-border"
          >
            {rest.map((slug) => {
              const p = copy.posts[slug];
              return (
                <Reveal key={slug}>
                  <Link
                    href={asRoute(`/blog/${slug}`)}
                    className="group flex gap-5 py-6 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
                  >
                    <span className="relative mt-1 h-20 w-28 shrink-0 overflow-hidden rounded-xl">
                      <Image src={cover(slug)} alt="" fill sizes="112px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase",
                          INK[slug].chip,
                        )}
                      >
                        {p.tags[0]}
                      </span>
                      <span className="mt-2 block font-display text-[20px] leading-7 font-extrabold text-foreground group-hover:underline group-hover:underline-offset-4">
                        {p.title}
                      </span>
                      <span className="mt-1.5 block text-[14.5px] leading-6 text-text-secondary">
                        {p.description}
                      </span>
                      <Meta date={p.date} minutes={p.readMinutes} className="mt-3" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Meta({ date, minutes, className }: { date: string; minutes: number; className?: string }) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5" aria-hidden="true" />
        <time dateTime={date}>{formatPostDate(date)}</time>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-3.5" aria-hidden="true" />
        {A.readTime(minutes)}
      </span>
    </p>
  );
}

/** One guide: narrow measure, a sticky contents list from `lg`, a "do this today" box at the end. */
export function BlogArticle({ slug }: { slug: PostSlug }) {
  const p = copy.posts[slug];
  const others = POSTS_BY_DATE.filter((s) => s !== slug).slice(0, 2);
  const last: PostSection | undefined = p.sections[p.sections.length - 1];
  return (
    <article className="mx-auto max-w-400 px-4 pt-10 lg:w-[92%] lg:px-0 lg:pt-16">
      <header className="mx-auto max-w-3xl text-center">
        <p className="flex flex-wrap justify-center gap-2" aria-label={A.tagsLabel}>
          {p.tags.map((t) => (
            <span
              key={t}
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase",
                INK[slug].chip,
              )}
            >
              {t}
            </span>
          ))}
        </p>
        <h1 className="mt-5 font-display text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[48px] lg:text-[54px]">
          <AccentTitle text={p.title} accent={p.accent} />
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-text-secondary">{p.description}</p>
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13.5px] text-muted-foreground">
          <span>{A.byline}</span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            <time dateTime={p.date}>{formatPostDate(p.date)}</time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />
            {A.readTime(p.readMinutes)}
          </span>
        </p>
      </header>

      <div
        className={cn("mx-auto mt-10 h-1.5 w-24 rounded-full bg-linear-to-r", INK[slug].band)}
        aria-hidden="true"
      />

      <figure className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-3xl border border-border">
        <Image
          src={cover(slug)}
          alt={p.coverAlt}
          width={1536}
          height={1024}
          sizes="(min-width: 1024px) 64rem, 100vw"
          className="aspect-2/1 w-full object-cover"
          preload
        />
      </figure>

      <div className="mx-auto mt-12 grid max-w-5xl gap-12 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label={A.tocLabel} className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {A.tocLabel}
          </p>
          <ol className="mt-3 flex flex-col gap-2 border-l border-border">
            {p.sections.map((s, i) => (
              <li key={s.heading}>
                <a
                  href={`#${sectionId(slug, i)}`}
                  className="-ml-px block border-l-2 border-transparent pl-4 text-[14px] leading-6 text-text-secondary hover:border-foreground hover:text-foreground"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-2xl min-w-0">
          {p.sections.map((s, i) => (
            <section
              key={s.heading}
              aria-labelledby={sectionId(slug, i)}
              className={cn(i > 0 && "mt-12")}
            >
              <h2
                id={sectionId(slug, i)}
                className="scroll-mt-28 font-display text-[26px] leading-8 font-extrabold tracking-[-0.02em] text-foreground"
              >
                {s.heading}
              </h2>
              {s.paragraphs.map((para) => (
                <p key={para} className="mt-5 text-[17px] leading-8 text-foreground/90">
                  {para}
                </p>
              ))}
            </section>
          ))}
          {last?.bullets ? (
            <aside
              aria-label={A.doTodayLabel}
              className={cn("mt-12 rounded-2xl border p-6", INK[slug].chip, "border-current/10")}
            >
              <p className="text-[12px] font-bold tracking-wider uppercase">{A.doTodayLabel}</p>
              <ol className="mt-3 flex flex-col gap-2.5">
                {last.bullets.map((b, i) => (
                  <li key={b} className="flex gap-3 text-[15.5px] leading-7 text-foreground">
                    <span className="font-display text-[18px] font-extrabold">{i + 1}.</span>
                    {b}
                  </li>
                ))}
              </ol>
            </aside>
          ) : null}
        </div>
      </div>

      <footer className="mx-auto mt-20 max-w-5xl border-t border-border pt-10">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
            {A.moreLabel}
          </p>
          <Link
            href={asRoute("/blog")}
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-text-secondary hover:text-foreground"
          >
            {A.allLabel}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2">
          {others.map((o) => (
            <li key={o}>
              <Link
                href={asRoute(`/blog/${o}`)}
                className="group block rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase",
                    INK[o].chip,
                  )}
                >
                  {copy.posts[o].tags[0]}
                </span>
                <span className="mt-2 block font-display text-[18px] leading-6 font-extrabold text-foreground group-hover:underline group-hover:underline-offset-4">
                  {copy.posts[o].title}
                </span>
                <Meta
                  date={copy.posts[o].date}
                  minutes={copy.posts[o].readMinutes}
                  className="mt-3"
                />
              </Link>
            </li>
          ))}
        </ul>
      </footer>
    </article>
  );
}
