"use client";

import { formatISTDate, type ContractUpdateView } from "@aurevia/shared";

import { MediaGrid } from "./media-grid";

/** Creator progress notes, newest first, as a simple vertical feed. */
export function UpdatesList({
  updates,
  empty,
  imageAlt,
  processing,
}: {
  updates: ContractUpdateView[];
  empty: string;
  imageAlt: (n: number) => string;
  processing: string;
}) {
  if (!updates.length) return <p className="text-[13px] text-muted-foreground">{empty}</p>;
  return (
    <ol className="flex flex-col">
      {updates.map((u, i) => (
        <li key={u.id} className="flex gap-3">
          <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
            <span className="size-2.5 shrink-0 rounded-full bg-primary" />
            {i < updates.length - 1 ? <span className="mt-1 w-px flex-1 bg-border" /> : null}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 pb-5">
            <p className="text-[12px] text-muted-foreground">
              <time dateTime={u.createdAt}>{formatISTDate(u.createdAt)}</time>
            </p>
            <p className="text-[14px] leading-5 whitespace-pre-line text-foreground">{u.note}</p>
            <MediaGrid media={u.media} alt={imageAlt} processing={processing} />
          </div>
        </li>
      ))}
    </ol>
  );
}
