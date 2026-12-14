"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";

import { savedJobsCopy as copy } from "@/app/creator/jobs/copy";
import { Button } from "@/components/ui/button";
import { useToggleSaveJob } from "@/lib/api/public-jobs";

/** Bookmark toggle on a job card (creator dashboard). */
export function SaveJobButton({
  jobId,
  title,
  saved,
}: {
  jobId: string;
  title: string;
  saved: boolean;
}) {
  const toggle = useToggleSaveJob();
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={saved}
      aria-label={saved ? copy.unsave(title) : copy.save(title)}
      title={saved ? copy.unsave(title) : copy.save(title)}
      onClick={() =>
        toggle.mutate({ jobId, save: !saved }, { onError: () => toast.error(copy.saveFailed) })
      }
    >
      <Icon aria-hidden="true" className={saved ? "fill-primary text-primary" : undefined} />
    </Button>
  );
}
