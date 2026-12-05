import { formatFollowers, PLATFORMS, type Platform } from "@aurevia/shared";
import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";

import { socialCopy } from "./copy";
import { SectionHeading } from "./section-heading";

import type { SectionProps } from "./sections";

/** Brand-neutral platform colour dots (tokens only; no logos). */
const PLATFORM_DOT: Record<Platform, string> = {
  INSTAGRAM: "bg-accent",
  YOUTUBE: "bg-destructive",
  FACEBOOK: "bg-info",
  MOJ: "bg-primary",
  JOSH: "bg-success",
  LINKEDIN: "bg-info",
  X: "bg-foreground",
  SNAPCHAT: "bg-warning",
  OTHER: "bg-muted-foreground",
};

export const platformLabel = (platform: Platform) =>
  PLATFORMS.find((p) => p.value === platform)?.label ?? platform;

/**
 * One card per platform: colour dot, name, handle, followers (when the creator shows them),
 * and a link out. The primary platform comes first (the API orders it) and is highlighted.
 */
export function SocialSection({ profile }: SectionProps) {
  const showFollowers = profile.settings.showFollowerCounts;
  return (
    <div>
      <SectionHeading sectionKey="social">{socialCopy.title}</SectionHeading>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {profile.platforms.map((p) => {
          const label = platformLabel(p.platform);
          return (
            <li key={`${p.platform}-${p.handle}`}>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={socialCopy.openOn(label, p.handle)}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border p-4 transition-colors",
                  p.isPrimary
                    ? "border-primary-border bg-primary-soft/50 hover:bg-primary-soft"
                    : "border-border bg-card hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full bg-card ring-1 ring-border",
                  )}
                >
                  <span
                    className={cn("size-3 rounded-full", PLATFORM_DOT[p.platform])}
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
                    {label}
                    {p.isPrimary ? (
                      <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground uppercase">
                        {socialCopy.primary}
                      </span>
                    ) : null}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    @{p.handle}
                  </span>
                </span>
                {showFollowers ? (
                  <span className="text-right">
                    <span className="block font-display text-[16px] font-bold text-foreground tabular-nums">
                      {formatFollowers(p.followers)}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {socialCopy.followers}
                    </span>
                  </span>
                ) : (
                  <ExternalLink
                    className="size-4 shrink-0 text-muted-foreground transition group-hover:text-foreground"
                    aria-hidden="true"
                  />
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
