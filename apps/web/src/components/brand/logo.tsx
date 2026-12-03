import Image from "next/image";
import Link from "next/link";

import { BRAND_NAME } from "@/config/brand";
import { cn } from "@/lib/utils";

import type { Route } from "next";

export type LogoSize = 28 | 32 | 36;

const markSize: Record<LogoSize, string> = {
  28: "size-7",
  32: "size-8",
  36: "size-9",
};

const wordmarkSize: Record<LogoSize, string> = {
  28: "text-[16px]",
  32: "text-[18px]",
  36: "text-[20px]",
};

const wordmarkColors = [
  "#0789ed",
  "#ff5314",
  "#ffb900",
  "#00b659",
  "#079be8",
  "#6121eb",
  "#ff5314",
] as const;

export interface LogoProps {
  size?: LogoSize;
  withWordmark?: boolean;
  /** `/` on the public site, `/dashboard` inside the app. */
  href?: Route;
  className?: string;
  /** Responsive overrides, e.g. `lg:size-9` to grow the mark on desktop. */
  markClassName?: string;
  wordmarkClassName?: string;
}

export function Logo({
  size = 32,
  withWordmark = true,
  href = "/",
  className,
  markClassName,
  wordmarkClassName,
}: LogoProps) {
  return (
    <Link
      href={href}
      aria-label={withWordmark ? BRAND_NAME : `${BRAND_NAME} home`}
      className={cn("inline-flex shrink-0 items-center gap-2.5 rounded-md", className)}
    >
      <Image
        src="/icon.svg"
        alt=""
        width={size}
        height={size}
        unoptimized
        aria-hidden="true"
        className={cn("shrink-0", markSize[size], markClassName)}
      />
      {withWordmark ? (
        <span
          className={cn(
            "font-display leading-none font-extrabold tracking-[0.03em] uppercase",
            wordmarkSize[size],
            wordmarkClassName,
          )}
        >
          {Array.from(BRAND_NAME).map((letter, index) => (
            <span key={`${letter}-${index}`} style={{ color: wordmarkColors[index] }}>
              {letter}
            </span>
          ))}
        </span>
      ) : null}
    </Link>
  );
}
