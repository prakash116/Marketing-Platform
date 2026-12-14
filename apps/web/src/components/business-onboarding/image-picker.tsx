"use client";

import { ALLOWED_IMAGE_TYPES, type MediaPurpose } from "@aurevia/shared";
import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CropDialog } from "@/components/media/crop-dialog";
import { Button } from "@/components/ui/button";
import { useImageUpload } from "@/lib/api/media";
import { localPreviewUrl } from "@/lib/local-preview";
import { cn } from "@/lib/utils";

import { businessOnboardingCopy as copy } from "./copy";

/**
 * Pick → crop → upload → save image field. The cropped file goes through the media pipeline
 * and the new media id is handed to `onUploaded` (which saves it on the profile). `variant`
 * sets the crop aspect and preview shape (logo 1:1, cover 8:3 like the server's cover size).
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
  onRemove,
}: {
  id: string;
  label: string;
  hint: string;
  purpose: MediaPurpose;
  url: string | null;
  variant: "logo" | "cover";
  saving: boolean;
  onUploaded: (mediaId: string) => void;
  /** Shows a Remove button when there is an image. */
  onRemove?: () => void;
}) {
  const upload = useImageUpload();
  const input = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<{ url: string; name: string } | null>(null);
  const busy = upload.isPending || saving;

  // Free the local preview when it is replaced, cleared or the picker unmounts.
  useEffect(() => {
    const local = source?.url;
    return () => {
      if (local) URL.revokeObjectURL(local);
    };
  }, [source]);

  return (
    <div className={cn("flex gap-4", variant === "cover" ? "flex-col" : "items-center")}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden border border-dashed border-input bg-muted",
          variant === "logo" ? "size-20 rounded-2xl" : "aspect-[8/3] w-full rounded-xl",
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
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          className="hidden"
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
              toast.error(copy.branding.wrongType);
              return;
            }
            setSource({ url: localPreviewUrl(file), name: file.name });
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => input.current?.click()}
          >
            {busy ? copy.branding.uploading : url ? copy.branding.change : copy.branding.upload}
          </Button>
          {url && onRemove ? (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onRemove}>
              {copy.branding.remove}
            </Button>
          ) : null}
        </div>
      </div>

      <CropDialog
        source={source}
        preset={variant}
        onCancel={() => setSource(null)}
        onCropped={(file) => {
          setSource(null);
          upload.mutate(
            { file, purpose },
            {
              onSuccess: (media) => onUploaded(media.id),
              onError: () => toast.error(copy.branding.uploadError),
            },
          );
        }}
      />
    </div>
  );
}
