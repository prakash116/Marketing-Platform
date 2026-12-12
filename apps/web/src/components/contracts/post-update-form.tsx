"use client";

import { CONTRACT_UPDATE_LIMITS } from "@aurevia/shared";
import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Textarea } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { usePostContractUpdate } from "@/lib/api/contracts";
import { useImageUpload } from "@/lib/api/media";

import { postUpdateCopy as copy } from "./post-update-copy";

/** Creator: post a progress note (with up to 4 images) while the work is in progress. */
export function PostUpdateForm({ contractId }: { contractId: string }) {
  const post = usePostContractUpdate(contractId);
  const upload = useImageUpload();
  const fileInput = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [images, setImages] = useState<{ id: string; url: string | null }[]>([]);
  const [tried, setTried] = useState(false);
  const tooShort = note.trim().length < 2;

  const addFile = (file: File) =>
    upload.mutate(
      { file, purpose: "SAMPLE" },
      {
        onSuccess: (media) =>
          setImages((list) => [...list, { id: media.id, url: media.thumbUrl ?? media.url }]),
        onError: (error) => toast.error(error instanceof Error ? error.message : copy.failed),
      },
    );

  const submit = () => {
    setTried(true);
    if (tooShort) return;
    post.mutate(
      { note: note.trim(), mediaIds: images.map((i) => i.id) },
      {
        onSuccess: () => {
          toast.success(copy.posted);
          setNote("");
          setImages([]);
          setTried(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="update-note">{copy.label}</FieldLabel>
        <Textarea
          id="update-note"
          rows={3}
          maxLength={CONTRACT_UPDATE_LIMITS.noteMax}
          placeholder={copy.placeholder}
          value={note}
          aria-invalid={tried && tooShort ? true : undefined}
          aria-describedby={tried && tooShort ? "update-note-error" : undefined}
          onChange={(e) => setNote(e.target.value)}
        />
        {tried && tooShort ? <FieldError id="update-note-error">{copy.required}</FieldError> : null}
      </div>

      {images.length ? (
        <ul className="flex flex-wrap gap-2">
          {images.map((img, i) => (
            <li key={img.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- media CDN URL */}
              <img
                src={img.url ?? ""}
                alt={copy.imageAlt(i + 1)}
                className="size-16 rounded-lg border border-border object-cover"
              />
              <button
                type="button"
                aria-label={copy.removeImage(i + 1)}
                onClick={() => setImages((list) => list.filter((x) => x.id !== img.id))}
                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) addFile(file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={upload.isPending}
          disabled={images.length >= CONTRACT_UPDATE_LIMITS.mediaMax}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {copy.addImage(images.length, CONTRACT_UPDATE_LIMITS.mediaMax)}
        </Button>
        <Button type="submit" size="sm" loading={post.isPending} disabled={upload.isPending}>
          {copy.post}
        </Button>
      </div>
    </form>
  );
}
