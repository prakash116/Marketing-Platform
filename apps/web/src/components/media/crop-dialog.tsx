"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  CROP_PRESETS,
  CROP_ZOOM,
  clampCrop,
  coverScale,
  renderCrop,
  type CropPreset,
  type CropState,
  type Size,
} from "@/lib/image-crop";
import { cn } from "@/lib/utils";

import { cropCopy as copy } from "./copy";

import type { KeyboardEvent, PointerEvent } from "react";

const KEY_STEP = 10;
const INITIAL: CropState = { zoom: 1, x: 0, y: 0 };

/**
 * Crop-before-upload for logos (1:1) and covers (8:3, the server's cover size). The picked
 * file arrives as a local object URL; the result is a new File at the preset's output size.
 */
export function CropDialog({
  source,
  preset,
  onCancel,
  onCropped,
}: {
  /** null keeps the dialog closed. */
  source: { url: string; name: string } | null;
  preset: CropPreset;
  onCancel: () => void;
  onCropped: (file: File) => void;
}) {
  return (
    <Dialog
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent title={copy.title[preset]} className="max-w-xl">
        {source ? (
          // Keyed by URL so a new file starts from a fresh, centred crop.
          <Cropper
            key={source.url}
            source={source}
            preset={preset}
            onCancel={onCancel}
            onCropped={onCropped}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Cropper({
  source,
  preset,
  onCancel,
  onCropped,
}: {
  source: { url: string; name: string };
  preset: CropPreset;
  onCancel: () => void;
  onCropped: (file: File) => void;
}) {
  const frameRef = useRef<HTMLButtonElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; start: CropState } | null>(null);
  const [frame, setFrame] = useState<Size | null>(null);
  const [image, setImage] = useState<Size | null>(null);
  const [crop, setCrop] = useState<CropState>(INITIAL);
  const [working, setWorking] = useState(false);

  // Track the frame's rendered size: the crop maths works in on-screen pixels.
  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFrame({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const ready = frame !== null && image !== null && frame.width > 0;
  const update = (next: CropState) => {
    if (ready) setCrop(clampCrop(next, image, frame));
  };

  const scale = ready ? coverScale(image, frame) * crop.zoom : 0;
  const drawn = ready
    ? {
        width: image.width * scale,
        height: image.height * scale,
        left: (frame.width - image.width * scale) / 2 + crop.x,
        top: (frame.height - image.height * scale) / 2 + crop.y,
      }
    : null;

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, start: crop };
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== event.pointerId) return;
    update({ ...d.start, x: d.start.x + event.clientX - d.x, y: d.start.y + event.clientY - d.y });
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      update({ ...crop, x: crop.x + move[0], y: crop.y + move[1] });
    } else if (event.key === "+" || event.key === "=") {
      update({ ...crop, zoom: crop.zoom + CROP_ZOOM.step * 2 });
    } else if (event.key === "-") {
      update({ ...crop, zoom: crop.zoom - CROP_ZOOM.step * 2 });
    }
  };

  const apply = async () => {
    const node = imageRef.current;
    if (!ready || !node) return;
    setWorking(true);
    try {
      onCropped(await renderCrop(node, crop, frame, preset, source.name));
    } catch {
      toast.error(copy.failed);
      setWorking(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-muted-foreground">{copy.hint}</p>
      <div className={cn("mx-auto w-full", preset === "logo" && "max-w-72")}>
        <button
          ref={frameRef}
          type="button"
          aria-label={copy.frameLabel}
          className={cn(
            "relative block w-full cursor-grab touch-none overflow-hidden bg-muted outline-none select-none active:cursor-grabbing",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            preset === "logo" ? "rounded-2xl" : "rounded-xl",
          )}
          style={{ aspectRatio: CROP_PRESETS[preset].aspect }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img
            ref={imageRef}
            src={source.url}
            alt=""
            draggable={false}
            onLoad={(event) =>
              setImage({
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              })
            }
            onError={() => toast.error(copy.failed)}
            className={cn("absolute max-w-none", !drawn && "invisible")}
            style={drawn ?? undefined}
          />
          {!ready ? (
            <span className="absolute inset-0 flex items-center justify-center text-[13px] text-muted-foreground">
              {copy.loading}
            </span>
          ) : null}
          {/* Rule-of-thirds guide. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33.2%,rgb(255_255_255/0.45)_33.3%,transparent_33.4%,transparent_66.6%,rgb(255_255_255/0.45)_66.7%,transparent_66.8%),linear-gradient(to_bottom,transparent_33.2%,rgb(255_255_255/0.45)_33.3%,transparent_33.4%,transparent_66.6%,rgb(255_255_255/0.45)_66.7%,transparent_66.8%)]"
          />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={copy.zoomOut}
          disabled={!ready || crop.zoom <= CROP_ZOOM.min}
          onClick={() => update({ ...crop, zoom: crop.zoom - CROP_ZOOM.step * 4 })}
        >
          <Minus aria-hidden="true" />
        </Button>
        <input
          type="range"
          aria-label={copy.zoom}
          min={CROP_ZOOM.min}
          max={CROP_ZOOM.max}
          step={CROP_ZOOM.step}
          value={crop.zoom}
          disabled={!ready}
          onChange={(event) => update({ ...crop, zoom: Number(event.target.value) })}
          className="h-2 flex-1 cursor-pointer accent-primary"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={copy.zoomIn}
          disabled={!ready || crop.zoom >= CROP_ZOOM.max}
          onClick={() => update({ ...crop, zoom: crop.zoom + CROP_ZOOM.step * 4 })}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={working}>
          {copy.cancel}
        </Button>
        <Button type="button" onClick={() => void apply()} disabled={!ready} loading={working}>
          {copy.apply}
        </Button>
      </div>
    </div>
  );
}
