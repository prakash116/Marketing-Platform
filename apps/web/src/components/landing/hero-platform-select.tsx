"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { useState, type ReactNode } from "react";

import { landingCopy } from "@/app/(marketing)/copy";

const copy = landingCopy.hero.search;
const ANY = "ANY";

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

function YouTubeGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5">
      <rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" />
      <path d="M10 9l5 3-5 3z" fill="#fff" />
    </svg>
  );
}

type Option = { value: string; label: string; icon: ReactNode; badge: string };

const anyOption: Option = {
  value: ANY,
  label: copy.platforms.any,
  icon: <Globe className="size-3.5" aria-hidden="true" />,
  badge: "bg-accent-100 text-accent-700",
};

const options: Option[] = [
  anyOption,
  {
    value: "INSTAGRAM",
    label: copy.platforms.INSTAGRAM,
    icon: <InstagramGlyph />,
    badge: "bg-linear-to-br from-[#feda75] via-[#d62976] to-[#4f5bd5] text-white",
  },
  {
    value: "YOUTUBE",
    label: copy.platforms.YOUTUBE,
    icon: <YouTubeGlyph />,
    badge: "bg-[#ffe5e5] text-[#ff0000]",
  },
];

/**
 * Platform picker in the hero search. A Radix select styled as a pill, with a branded menu.
 * Radix renders a hidden native `<select>` for the form, so the GET submit still carries
 * `?platform=`; "Any platform" drops the name so the URL stays clean.
 */
export function HeroPlatformSelect() {
  const [value, setValue] = useState(ANY);
  const current = options.find((o) => o.value === value) ?? anyOption;

  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={setValue}
      name={value === ANY ? undefined : "platform"}
    >
      <SelectPrimitive.Trigger
        aria-label={copy.platformLabel}
        className="group/trigger inline-flex h-full shrink-0 cursor-pointer items-center gap-2 rounded-pill bg-accent-50 pr-3 pl-1.5 text-[13px] font-semibold text-accent-800 transition-colors outline-none hover:bg-accent-100 focus-visible:ring-2 focus-visible:ring-accent-400 data-[state=open]:bg-accent-100 sm:pr-3.5 sm:text-[14px]"
      >
        <span
          className={`grid size-7 place-items-center rounded-full ${current.badge} shadow-sm`}
          aria-hidden="true"
        >
          {current.icon}
        </span>
        <SelectPrimitive.Value>{current.label}</SelectPrimitive.Value>
        <ChevronDown
          aria-hidden="true"
          className="size-4 text-accent-700/70 transition-transform duration-200 group-data-[state=open]/trigger:rotate-180"
        />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={10}
          align="start"
          className="z-50 min-w-56 overflow-hidden rounded-2xl border border-accent-900/8 bg-white p-1.5 text-accent-900 shadow-[0_20px_50px_-12px_rgb(49_46_129/0.35)] data-[state=open]:animate-pop-in"
        >
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold tracking-wider text-accent-900/45 uppercase">
            {copy.platformLabel}
          </p>
          <SelectPrimitive.Viewport>
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                className="flex h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-[14px] font-medium text-accent-900/80 outline-none select-none data-highlighted:bg-accent-50 data-highlighted:text-accent-900 data-[state=checked]:font-semibold data-[state=checked]:text-accent-900"
              >
                <span
                  className={`grid size-7 place-items-center rounded-full ${o.badge}`}
                  aria-hidden="true"
                >
                  {o.icon}
                </span>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="ml-auto">
                  <Check className="size-4 text-accent-600" aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
