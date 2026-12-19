import Link from "next/link";

import { landingCopy } from "@/app/(marketing)/copy";
import { Logo } from "@/components/brand/logo";

import type { Route } from "next";

const copy = landingCopy.footer;

/** Four link columns and a bottom bar. Links come from `copy.ts` so they are easy to audit. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer aria-label={copy.label} className="mt-20 border-t border-border bg-card lg:mt-28">
      <div className="mx-auto max-w-300 px-4 py-12 lg:px-8 lg:py-16">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-[14px] leading-6 text-text-secondary">
              {copy.tagline}
            </p>
          </div>
          {copy.columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-[13px] font-semibold tracking-wide text-foreground uppercase">
                {column.title}
              </p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href as Route}
                      prefetch={false}
                      className="inline-flex min-h-11 items-center text-[14px] text-text-secondary transition-colors hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none lg:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{copy.copyright(year)}</p>
          <p>{copy.madeIn}</p>
        </div>
      </div>
    </footer>
  );
}
