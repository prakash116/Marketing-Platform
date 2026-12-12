import { type DeliveryView } from "@aurevia/shared";
import { format } from "date-fns";
import { ExternalLink } from "lucide-react";

import { MediaGrid } from "@/components/contracts/media-grid";
import { postUpdateCopy } from "@/components/contracts/post-update-copy";
import { Card, CardContent } from "@/components/ui/card";

import { jobsCopy } from "./copy";
import { StatusBadge } from "./status-badge";

/** One submitted attempt, shown newest-first in the contract's delivery history. */
export function DeliveryCard({ delivery }: { delivery: DeliveryView }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between">
          <StatusBadge status={delivery.status} />
          <span className="text-[12px] text-muted-foreground">
            {format(new Date(delivery.createdAt), "d MMM yyyy, h:mm a")}
          </span>
        </div>
        {delivery.note ? (
          <p className="text-[13px] leading-5 text-foreground">{delivery.note}</p>
        ) : null}
        {delivery.links.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {delivery.links.map((link) => (
              <li key={link}>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
                >
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{link}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        <MediaGrid
          media={delivery.media}
          alt={postUpdateCopy.deliveryImageAlt}
          processing={postUpdateCopy.processing}
        />
        {delivery.feedback ? (
          <div className="rounded-lg bg-warning-soft p-3">
            <p className="text-[12px] font-semibold text-warning-soft-foreground">
              {jobsCopy.revisionFeedback}
            </p>
            <p className="mt-0.5 text-[13px] text-warning-soft-foreground">{delivery.feedback}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
