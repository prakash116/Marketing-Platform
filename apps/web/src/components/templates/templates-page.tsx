import { LayoutTemplate, ShieldCheck } from "lucide-react";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";

import { TEMPLATES, templatesCopy as copy } from "./copy";
import { TemplateGallery } from "./template-gallery";

export function templatesJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy.metaTitle,
    description: copy.metaDescription,
    url: `${origin}/templates`,
    mainEntity: { "@type": "ItemList", numberOfItems: TEMPLATES.length },
  };
}

/** Warm paper hero, then the chips and the wall of cards. */
export function TemplatesHero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-8 lg:px-0 lg:pt-16 lg:pb-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-b from-amber-50 via-background to-background dark:from-amber-400/[0.06] dark:via-background dark:to-background" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_31px,rgb(120_53_15/0.07)_32px)] mask-[linear-gradient(to_bottom,black,transparent_70%)] dark:bg-[repeating-linear-gradient(0deg,transparent,transparent_31px,rgb(255_255_255/0.05)_32px)]" />
      </div>
      <div className="mx-auto max-w-400 lg:w-[92%]">
        <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-amber-700/20 bg-amber-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-amber-900 uppercase dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          <LayoutTemplate className="size-3.5" aria-hidden="true" />
          {copy.hero.eyebrow}
        </span>
        <h1 className="mt-5 max-w-3xl font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px] lg:text-[58px]">
          <AccentTitle text={copy.hero.title} accent={copy.hero.accent} />
        </h1>
        <p className="mt-6 max-w-2xl text-[16px] leading-7 text-text-secondary sm:text-[17px] sm:leading-8">
          {copy.hero.intro}
        </p>
      </div>
    </section>
  );
}

export function TemplatesBody() {
  return <TemplateGallery />;
}

export function TemplatesRules() {
  const r = copy.rules;
  return (
    <section
      aria-labelledby="templates-rules-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal className="max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-pill border border-amber-700/20 bg-amber-50 px-3 py-1 text-[12px] font-bold tracking-wider text-amber-900 uppercase dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {r.eyebrow}
        </p>
        <h2
          id="templates-rules-title"
          className="mt-4 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-[48px]"
        >
          <AccentTitle text={r.title} accent={r.accent} />
        </h2>
      </Reveal>
      <Reveal group step={0.08} className="mt-10 grid gap-5 lg:grid-cols-3">
        {r.items.map((item, i) => (
          <Reveal key={item.title} className="rounded-2xl border border-border bg-card p-6">
            <span className="font-display text-[32px] font-extrabold text-amber-700 dark:text-amber-300">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="mt-2 text-[17px] font-bold text-foreground">{item.title}</p>
            <p className="mt-2 text-[15px] leading-7 text-text-secondary">{item.body}</p>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}
