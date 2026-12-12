"use client";

import { ImageIcon } from "lucide-react";

import type { ContractMediaView } from "@aurevia/shared";

/** Thumbnails of delivered / update images; each opens the full image in a new tab. */
export function MediaGrid({
  media,
  alt,
  processing,
}: {
  media: ContractMediaView[];
  alt: (n: number) => string;
  /** Shown in place of an image that is still being processed. */
  processing: string;
}) {
  if (!media.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {media.map((m, i) => (
        <li key={m.id}>
          {(m.url ?? m.thumbUrl) ? (
            <a
              href={m.url ?? m.thumbUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- media CDN URL */}
              <img
                src={m.thumbUrl ?? m.url ?? ""}
                alt={alt(i + 1)}
                loading="lazy"
                className="aspect-square w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
              />
            </a>
          ) : (
            <div className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[11px] text-muted-foreground">
              <ImageIcon className="size-4" aria-hidden="true" />
              {processing}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
