import { formatFollowers, PLATFORMS, type Platform } from "@aurevia/shared";
import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

import { socialCopy } from "./copy";
import { PlatformGlyph } from "./hero";
import { SectionHeading } from "./section-heading";

import type { SectionProps } from "./sections";

/** Soft wash behind each platform tile. */
const PLATFORM_WASH: Record<Platform, string> = {
  INSTAGRAM: "from-[#fde7f3] to-[#ffe9d6] dark:from-[#3a2234] dark:to-[#3a2a22]",
  YOUTUBE: "from-[#ffe4e4] to-[#fff1f1] dark:from-[#3a2224] dark:to-[#2a1c1e]",
  FACEBOOK: "from-[#e0ecff] to-[#eef4ff] dark:from-[#1f2a44] dark:to-[#1a2236]",
  MOJ: "from-[#e9e7ff] to-[#f3f1ff] dark:from-[#2a2650] dark:to-[#211f3c]",
  JOSH: "from-[#dcfce7] to-[#ecfdf5] dark:from-[#1b3328] dark:to-[#182a22]",
  LINKEDIN: "from-[#dbeafe] to-[#eff6ff] dark:from-[#1b2c40] dark:to-[#172433]",
  X: "from-[#e5e7eb] to-[#f3f4f6] dark:from-[#262a33] dark:to-[#1f232b]",
  SNAPCHAT: "from-[#fef9c3] to-[#fefce8] dark:from-[#3a3620] dark:to-[#2d2a1b]",
  OTHER: "from-[#f1f5f9] to-[#f8fafc] dark:from-[#242836] dark:to-[#1e212c]",
};

export const platformLabel = (platform: Platform) =>
  PLATFORMS.find((p) => p.value === platform)?.label ?? platform;

/**
 * One tile per platform: brand glyph on a soft wash, name, handle, followers (when the
 * creator shows them) and an arrow out. The primary platform comes first (the API orders
 * it) and carries a gradient frame.
 */
export function SocialSection({ profile }: SectionProps) {
  const showFollowers = profile.settings.showFollowerCounts;
  return (
    <div>
      <SectionHeading sectionKey="social">{socialCopy.title}</SectionHeading>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {profile.platforms.map((p) => {
          const label = platformLabel(p.platform);
          return (
            <li
              key={`${p.platform}-${p.handle}`}
              className={cn(
                "rounded-[1.4rem] p-px",
                p.isPrimary
                  ? "bg-linear-to-br from-accent-500 via-violet-400 to-coral-500"
                  : "bg-border",
              )}
            >
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={socialCopy.openOn(label, p.handle)}
                className={cn(
                  "group relative flex h-full items-center gap-4 overflow-hidden rounded-[calc(1.4rem-1px)] bg-linear-to-br p-4 transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  PLATFORM_WASH[p.platform],
                )}
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-900 shadow-sm [&_span]:text-[13px] [&_svg]:size-5">
                  <PlatformGlyph platform={p.platform} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
                    {label}
                    {p.isPrimary ? (
                      <span className="rounded-pill bg-linear-to-r from-accent-500 to-coral-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                        {socialCopy.primary}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-[13px] text-text-secondary">
                    @{p.handle}
                  </span>
                </span>
                {showFollowers ? (
                  <span className="text-right">
                    <span className="block font-display text-[20px] leading-6 font-extrabold text-foreground tabular-nums">
                      {formatFollowers(p.followers)}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {socialCopy.followers}
                    </span>
                  </span>
                ) : null}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-700 transition group-hover:bg-slate-900 group-hover:text-white dark:bg-white/10 dark:text-white">
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
