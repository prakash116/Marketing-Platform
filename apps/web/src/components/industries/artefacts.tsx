import {
  Bell,
  CalendarCheck,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Scissors,
  Star,
  Tag,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { artefactCopy as a } from "./artefact-copy";
import { SHARED } from "./copy";
import { INDUSTRY_PALETTES, type IndustrySlug } from "./industries";

import type { ReactNode } from "react";

/*
 * Six drawn artefacts, one per hero. Each is the object that industry's week
 * turns on: an offer and a booking, an appointment book, a catalogue, a
 * reminder slip, a membership card, a demo seat. Nothing here is a screenshot
 * of a real account, and each carries the "Sample" badge and a figcaption.
 */

function Frame({
  slug,
  label,
  children,
  className,
}: {
  slug: IndustrySlug;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const palette = INDUSTRY_PALETTES[slug];
  return (
    <figure aria-label={label} className={cn("relative", className)}>
      <span
        className={cn(
          "absolute -top-3 left-5 z-10 inline-flex h-6 items-center rounded-pill px-2.5 text-[11px] font-bold tracking-wider uppercase shadow-sm",
          palette.soft,
        )}
      >
        {SHARED.sampleBadge}
      </span>
      {children}
      <figcaption className="text-text-tertiary mt-3 text-[12px] leading-5">
        {SHARED.artefactNote}
      </figcaption>
    </figure>
  );
}

/** A chat bubble. `out` is the shop's side. */
function Bubble({ out = false, children }: { out?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-5 shadow-sm",
        out
          ? "ml-auto rounded-br-md bg-[#dcf8c6] text-[#0b1a16]"
          : "rounded-bl-md bg-white text-slate-900",
      )}
    >
      {children}
    </div>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-black/5 bg-white p-4 text-slate-900 shadow-[0_18px_40px_-24px_rgb(15_23_42/0.45)] dark:border-white/10",
        className,
      )}
    >
      {children}
    </div>
  );
}

function RestaurantsArtefact() {
  const c = a.restaurants;
  return (
    <Frame slug="restaurants" label={c.label}>
      <div className="grid gap-3">
        <div className="rounded-3xl bg-[#0b141a] p-4 ring-1 ring-white/10">
          <div className="flex items-center justify-between px-1 pb-3 text-[12px] text-white/60">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white/90">
              <MessageCircle className="size-3.5" aria-hidden="true" />
              {c.shop}
            </span>
            <span>{c.time}</span>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl bg-[#0f1b20] p-3">
            <Bubble out>{c.broadcast}</Bubble>
            <Bubble>{c.replyIn}</Bubble>
            <Bubble out>{c.replyOut}</Bubble>
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <Card>
            <div className="flex items-center gap-1 text-amber-500" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
            </div>
            <p className="mt-1.5 text-[13px] leading-5">
              <span className="font-semibold">{c.reviewName}</span> · {c.reviewText}
            </p>
            <p className="mt-2 border-l-2 border-orange-400 pl-2.5 text-[12.5px] leading-5 text-slate-600">
              {c.reviewReply}
            </p>
          </Card>
          <Card className="flex min-w-28 flex-col justify-center text-center">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {c.bookingsLabel}
            </span>
            <span className="mt-1 font-display text-[26px] leading-8 font-extrabold text-orange-600">
              {c.bookings}
            </span>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function SalonsArtefact() {
  const c = a.salons;
  const tone = {
    confirmed: "bg-rose-50 text-rose-800 ring-rose-200",
    reminded: "bg-amber-50 text-amber-800 ring-amber-200",
    open: "bg-slate-50 text-slate-500 ring-slate-200 border-dashed",
  } as const;
  return (
    <Frame slug="salons" label={c.label}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <Card className="p-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Scissors className="size-4 text-rose-500" aria-hidden="true" />
              {c.shop}
            </span>
            <span className="text-[12px] font-semibold text-slate-500">{c.dayLabel}</span>
          </div>
          <ul className="flex flex-col gap-1.5 p-3">
            {c.slots.map((slot) => (
              <li
                key={slot.time}
                className={cn(
                  "grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-[13px] ring-1",
                  tone[slot.state],
                )}
              >
                <span className="font-mono text-[12px] font-semibold tabular-nums">
                  {slot.time}
                </span>
                <span className="truncate">
                  <span className="font-semibold">{slot.who}</span>
                  {slot.stylist ? <span className="text-slate-500"> · {slot.stylist}</span> : null}
                </span>
                <span className="text-[11px] font-semibold">{c.stateLabels[slot.state]}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="flex flex-col gap-2 p-3">
          <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-xl" aria-hidden="true">
            <div className="aspect-[3/4] bg-linear-to-b from-stone-300 to-stone-400" />
            <div className="aspect-[3/4] bg-linear-to-b from-rose-200 via-amber-200 to-amber-300" />
          </div>
          <span className="text-[12px] font-semibold">{c.beforeAfter}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Check className="size-3 text-emerald-600" aria-hidden="true" />
            {c.consent}
          </span>
        </Card>
      </div>
    </Frame>
  );
}

function RetailArtefact() {
  const c = a.retail;
  return (
    <Frame slug="retail" label={c.label}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <Card className="relative overflow-hidden p-3">
          <span className="absolute top-3 -right-9 rotate-45 bg-linear-to-r from-amber-500 to-orange-500 px-10 py-1 text-[11px] font-bold tracking-wider text-white uppercase shadow-md">
            {c.sticker}
          </span>
          <p className="px-1 pb-2 font-semibold">{c.shop}</p>
          <ul className="grid grid-cols-2 gap-2">
            {c.products.map((p, i) => (
              <li key={p.name} className="overflow-hidden rounded-xl border border-slate-100">
                <div
                  aria-hidden="true"
                  className={cn(
                    "aspect-[5/4] bg-linear-to-br",
                    [
                      "from-amber-200 to-rose-300",
                      "from-emerald-200 to-teal-400",
                      "from-fuchsia-200 to-violet-400",
                      "from-orange-200 to-red-400",
                    ][i],
                  )}
                />
                <div className="flex items-center justify-between px-2 py-1.5 text-[12px]">
                  <span className="truncate">{p.name}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <Tag className="size-3" aria-hidden="true" />
                    {p.price}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <p className="px-1 pt-2.5 text-[12px] leading-5 text-slate-500">{c.footer}</p>
        </Card>
        <Card className="flex flex-col justify-center gap-1.5 bg-sky-50/60">
          <Clock className="size-5 text-sky-700" aria-hidden="true" />
          <span className="text-[11px] font-semibold text-slate-600">{c.hours}</span>
          <span className="font-display text-[17px] leading-6 font-extrabold text-slate-900">
            {c.hoursValue}
          </span>
        </Card>
      </div>
    </Frame>
  );
}

function ClinicsArtefact() {
  const c = a.clinics;
  return (
    <Frame slug="clinics" label={c.label}>
      <div className="grid gap-3">
        <Card className="border-l-4 border-l-sky-500">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <Bell className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                {c.reminderTitle}
              </p>
              <p className="mt-0.5 font-semibold">{c.reminderBody}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[12.5px] text-slate-600">
                <MapPin className="size-3.5" aria-hidden="true" />
                {c.address}
              </p>
              <p className="mt-2 text-[12px] font-semibold text-sky-700">{c.reminderNote}</p>
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <Card>
            <div className="flex items-center gap-1 text-amber-500" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
            </div>
            <p className="mt-1.5 text-[13px] leading-5">
              <span className="font-semibold">{c.reviewName}</span> · {c.reviewText}
            </p>
            <p className="mt-2 border-l-2 border-sky-400 pl-2.5 text-[12.5px] leading-5 text-slate-600">
              {c.reviewReply}
            </p>
          </Card>
          <Card className="flex min-w-28 flex-col justify-center text-center">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {c.noShowLabel}
            </span>
            <span className="mt-1 font-display text-[26px] leading-8 font-extrabold text-sky-700">
              {c.noShow}
            </span>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function GymsArtefact() {
  const c = a.gyms;
  return (
    <Frame slug="gyms" label={c.label}>
      <div className="grid gap-3">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-violet-600 via-violet-700 to-fuchsia-700 p-5 text-white shadow-[0_24px_50px_-24px_rgb(124_58_237/0.8)]">
          <span
            aria-hidden="true"
            className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10 blur-2xl"
          />
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold tracking-[0.18em] uppercase opacity-80">
              {c.gym}
            </span>
            <span className="rounded-pill bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
              {c.daysLeft}
            </span>
          </div>
          <p className="mt-8 font-display text-[22px] leading-7 font-extrabold">{c.member}</p>
          <p className="text-[13px] opacity-85">{c.plan}</p>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-[12px] opacity-80">{c.expires}</span>
            <span className="rounded-pill bg-white px-3 py-1.5 text-[12.5px] font-bold text-violet-800">
              {c.renew}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-dashed border-violet-300">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-violet-700 uppercase">
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              {c.trialTitle}
            </span>
            <p className="mt-1.5 font-semibold">{c.trialSlot}</p>
            <p className="text-[12px] text-slate-500">{c.trialNote}</p>
          </Card>
          <Card className="flex items-center">
            <Bubble out>{c.checkin}</Bubble>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function CoachingArtefact() {
  const c = a.coaching;
  return (
    <Frame slug="coaching" label={c.label}>
      <div className="grid gap-3">
        <Card className="border-l-4 border-l-emerald-500">
          <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            {c.demoTitle}
          </p>
          <p className="mt-0.5 font-semibold">{c.demoBody}</p>
          <p className="text-[12.5px] text-slate-600">{c.demoNote}</p>
        </Card>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <Card className="bg-[linear-gradient(to_bottom,transparent_27px,rgb(15_23_42/0.08)_28px)] bg-size-[100%_28px] pt-3">
            <p className="text-[11px] font-semibold tracking-wider text-emerald-700 uppercase">
              {c.updateTitle} · {c.centre}
            </p>
            <ul className="mt-1 text-[13.5px] leading-7">
              {c.updateLines.map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="flex min-w-28 flex-col justify-center text-center">
            <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {c.seatsLabel}
            </span>
            <span className="mt-1 font-display text-[26px] leading-8 font-extrabold text-emerald-700">
              {c.seats}
            </span>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

const ARTEFACTS: Record<IndustrySlug, () => ReactNode> = {
  restaurants: RestaurantsArtefact,
  salons: SalonsArtefact,
  retail: RetailArtefact,
  clinics: ClinicsArtefact,
  gyms: GymsArtefact,
  coaching: CoachingArtefact,
};

export function IndustryArtefact({ slug }: { slug: IndustrySlug }) {
  const Artefact = ARTEFACTS[slug];
  return <Artefact />;
}
