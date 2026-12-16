import { Plus } from "lucide-react";

import { landingCopy } from "@/app/(marketing)/copy";
import { Reveal } from "@/components/motion/reveal";
import { fadeUp, stagger } from "@/lib/motion";

const copy = landingCopy.faq;

/** `FAQPage` structured data for the six questions (rich results). */
export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/**
 * Six questions as native `<details>` (no JS, keyboard and screen-reader friendly), the
 * plus icon rotating to a cross when open.
 */
export function FaqSection() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-4 pt-20 lg:px-8 lg:pt-28">
      <Reveal className="text-center">
        <p className="text-[13px] font-semibold tracking-wide text-accent-600 uppercase">
          {copy.eyebrow}
        </p>
        <h2
          id="faq-title"
          className="mt-3 font-display text-[32px] leading-10 font-extrabold tracking-[-0.02em] text-foreground sm:text-[40px] sm:leading-12"
        >
          {copy.title}
        </h2>
      </Reveal>
      <Reveal variants={stagger(0.05)} className="mt-10 flex flex-col gap-3">
        {copy.items.map((item) => (
          <Reveal key={item.q} variants={fadeUp}>
            <details className="group rounded-2xl border border-border bg-card open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-[16px] leading-6 font-semibold text-foreground focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                {item.q}
                <Plus
                  className="size-5 shrink-0 text-accent-700 transition-transform duration-250 ease-expo group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-7 text-text-secondary">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </Reveal>
    </section>
  );
}
