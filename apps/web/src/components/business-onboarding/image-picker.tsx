"use client";

import { ImagePlus } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useImageUpload } from "@/lib/api/media";
import { cn } from "@/lib/utils";

import { businessOnboardingCopy as copy } from "./copy";

import type { MediaPurpose } from "@aurevia/shared";

/**
 * Upload-then-save image field: the file goes through the media pipeline and the new media id
 * is handed to `onUploaded` (which saves it on the profile). `variant` sets the preview shape.
 */
export function ImagePicker({
  id,
  label,
  hint,
  purpose,
  url,
  variant,
  saving,
  onUploaded,
}: {
  id: string;
  label: string;
  hint: string;
  purpose: MediaPurpose;
  url: string | null;
  variant: "logo" | "cover";
  saving: boolean;
  onUploaded: (mediaId: string) => void;
}) {
  const upload = useImageUpload();
  const input = useRef<HTMLInputElement>(null);
  const busy = upload.isPending || saving;

  return (
    <div className={cn("flex gap-4", variant === "cover" ? "flex-col" : "items-center")}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden border border-dashed border-input bg-muted",
          variant === "logo" ? "size-20 rounded-2xl" : "aspect-[3/1] w-full rounded-xl",
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned media URL
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-6 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div>
        <p id={`${id}-label`} className="text-[13px] font-semibold text-foreground">
          {label}
        </p>
        <p className="mb-2 text-[12px] text-muted-foreground">{hint}</p>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            upload.mutate(
              { file, purpose },
              {
                onSuccess: (media) => onUploaded(media.id),
                onError: () => toast.error(copy.branding.uploadError),
              },
            );
          }}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={busy}
          onClick={() => input.current?.click()}
        >
          {busy ? copy.branding.uploading : url ? copy.branding.change : copy.branding.upload}
        </Button>
      </div>
    </div>
  );
}
