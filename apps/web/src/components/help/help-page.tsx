import { ArrowRight, LifeBuoy, MessageCircle, PhoneCall } from "lucide-react";
import Link from "next/link";

import { AccentTitle } from "@/components/landing/accent-title";
import { Reveal } from "@/components/motion/reveal";
import { asRoute } from "@/components/site-header/nav-config";
import { env } from "@/config/env";

import { helpCopy as copy } from "./copy";
import { HelpSearch } from "./help-search";

export function helpWhatsappHref(number = env.NEXT_PUBLIC_WHATSAPP_NUMBER): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?${new URLSearchParams({ text: copy.contact.whatsappMessage })}`;
}

/** FAQPage over every question in every topic. */
export function helpJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: copy.metaTitle,
    url: `${origin}/help`,
    mainEntity: copy.topics.flatMap((t) =>
      t.items.map((i) => ({
        "@type": "Question",
        name: i.q,
        acceptedAnswer: { "@type": "Answer", text: i.a },
      })),
    ),
  };
}

/** Centred hero with the search box as the hero's object, then the rail and the questions. */
export function HelpHero() {
  return (
    <section className="relative isolate overflow-hidden px-4 pt-10 pb-6 text-center lg:px-0 lg:pt-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-linear-to-b from-sky-50 via-background to-background dark:from-sky-400/[0.06] dark:via-background dark:to-background" />
        <div className="absolute top-0 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-500/10" />
      </div>
      <span className="inline-flex h-8 items-center gap-2 rounded-pill border border-sky-700/20 bg-sky-50 px-3.5 text-[11px] font-bold tracking-[0.14em] text-sky-900 uppercase dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200">
        <LifeBuoy className="size-3.5" aria-hidden="true" />
        {copy.hero.eyebrow}
      </span>
      <h1 className="mx-auto mt-5 max-w-3xl font-display text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-[52px]">
        <AccentTitle text={copy.hero.title} accent={copy.hero.accent} />
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-[16px] leading-7 text-text-secondary">
        {copy.hero.intro}
      </p>
    </section>
  );
}

export function HelpBody() {
  return (
    <div className="pt-4">
      <HelpSearch />
    </div>
  );
}

export function HelpContact() {
  const c = copy.contact;
  const whatsapp = helpWhatsappHref();
  return (
    <section
      aria-labelledby="help-contact-title"
      className="mx-auto max-w-400 px-4 pt-20 lg:w-[92%] lg:px-0 lg:pt-28"
    >
      <Reveal
        variant="scale"
        className="grid gap-8 rounded-3xl bg-linear-to-br from-[#0f172a] via-[#111c3a] to-[#0b2a3a] p-8 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:p-12"
      >
        <div>
          <p className="text-[12px] font-bold tracking-wider text-sky-300 uppercase">{c.eyebrow}</p>
          <h2
            id="help-contact-title"
            className="mt-3 font-display text-[30px] leading-9 font-extrabold tracking-[-0.02em] sm:text-[38px] sm:leading-[46px]"
          >
            <AccentTitle text={c.title} accent={c.accent} tone="light" />
          </h2>
          <p className="mt-4 max-w-xl text-[15.5px] leading-7 text-white/75">{c.body}</p>
          <p className="mt-3 text-[13px] text-white/55">{c.hours}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-white px-6 text-[15px] font-semibold text-slate-900 transition hover:-translate-y-px"
            >
              <MessageCircle className="size-4 text-emerald-600" aria-hidden="true" />
              {c.whatsapp}
            </a>
          ) : null}
          <Link
            href={asRoute("/demo")}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-pill border border-white/25 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10"
          >
            <PhoneCall className="size-4" aria-hidden="true" />
            {c.demo}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
