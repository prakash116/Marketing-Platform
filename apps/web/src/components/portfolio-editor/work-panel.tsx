"use client";

import {
  type CreatorSampleView,
  SampleKind,
  WORK_ITEM_LIMITS,
  type WorkItemInput,
} from "@aurevia/shared";
import { ChevronDown, ChevronUp, Download, ImagePlus, Megaphone, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { workEditor } from "@/app/creator/portfolio/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { env } from "@/config/env";
import { useImageUpload } from "@/lib/api/media";
import { useImportableContracts, useWorkItemMutations, useWorkItems } from "@/lib/api/portfolio";
import { cn } from "@/lib/utils";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

type AddKind = "IMAGE" | "REEL_LINK" | "VIDEO_LINK" | "CAMPAIGN";

export function WorkPanel({ onSaved }: { onSaved: () => void }) {
  const items = useWorkItems();
  const { add, update, remove, reorder } = useWorkItemMutations();
  const upload = useImageUpload();

  const [addKind, setAddKind] = useState<AddKind | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const importable = useImportableContracts(importOpen);
  const [undo, setUndo] = useState<{ label: string; input: WorkItemInput } | null>(null);
  const undoTimer = useRef<number | null>(null);

  const list = items.data ?? [];
  const featuredCount = list.filter((i) => i.isFeatured).length;

  const saved = () => onSaved();

  const move = (index: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    const ids = list.map((i) => i.id);
    const [id] = ids.splice(index, 1);
    if (!id) return;
    ids.splice(to, 0, id);
    reorder.mutate({ ids }, { onSuccess: saved });
  };

  const toggleFeatured = (item: CreatorSampleView) => {
    update.mutate({ id: item.id, isFeatured: !item.isFeatured }, { onSuccess: saved });
  };

  const removeWithUndo = (item: CreatorSampleView) => {
    const input = toInput(item);
    remove.mutate(item.id, {
      onSuccess: () => {
        saved();
        if (!input) return;
        setUndo({ label: item.title ?? workEditor.untitled, input });
        if (undoTimer.current) window.clearTimeout(undoTimer.current);
        undoTimer.current = window.setTimeout(() => setUndo(null), 6000);
      },
    });
  };

  const restore = () => {
    if (!undo) return;
    add.mutate(undo.input, { onSuccess: saved });
    setUndo(null);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{workEditor.title}</CardTitle>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setImportOpen(true)}>
            <Download aria-hidden="true" /> {workEditor.import}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-[12.5px] text-muted-foreground">
          {workEditor.counts(
            list.length,
            WORK_ITEM_LIMITS.max,
            featuredCount,
            WORK_ITEM_LIMITS.featuredMax,
          )}
        </p>

        <ul className="flex flex-col gap-2">
          {list.map((item, index) => {
            const thumb =
              item.kind === "IMAGE"
                ? (item.media?.thumbUrl ?? item.media?.url)
                : (item.thumbnail?.thumbUrl ?? item.thumbnail?.url);
            return (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-border p-2.5"
              >
                <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {thumb ? (
                    <Image
                      src={thumb}
                      alt=""
                      fill
                      unoptimized={unoptimized}
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <Megaphone
                      className="m-auto mt-3 size-5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-foreground">
                    {item.title ?? workEditor.untitled}
                  </p>
                  <p className="truncate text-[12px] text-muted-foreground">
                    {workEditor.kinds[item.kind]}
                    {item.brandName ? ` · ${item.brandName}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={workEditor.featureToggle(item.title ?? workEditor.untitled)}
                  aria-pressed={item.isFeatured}
                  disabled={!item.isFeatured && featuredCount >= WORK_ITEM_LIMITS.featuredMax}
                  onClick={() => toggleFeatured(item)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-md disabled:opacity-30",
                    item.isFeatured
                      ? "text-warning"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Star
                    className={cn("size-4", item.isFeatured && "fill-warning")}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  aria-label={workEditor.moveUp(item.title ?? workEditor.untitled)}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={workEditor.moveDown(item.title ?? workEditor.untitled)}
                  disabled={index === list.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={workEditor.remove(item.title ?? workEditor.untitled)}
                  onClick={() => removeWithUndo(item)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        {undo ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl bg-foreground px-4 py-2.5 text-[13px] text-background"
          >
            {workEditor.removed(undo.label)}
            <Button size="sm" variant="secondary" onClick={restore}>
              {workEditor.undo}
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {(Object.keys(workEditor.kinds) as AddKind[]).map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="secondary"
              disabled={list.length >= WORK_ITEM_LIMITS.max}
              onClick={() => setAddKind(kind)}
            >
              <ImagePlus aria-hidden="true" /> {workEditor.add(workEditor.kinds[kind] ?? kind)}
            </Button>
          ))}
        </div>
      </CardContent>

      {addKind ? (
        <AddDialog
          kind={addKind}
          onClose={() => setAddKind(null)}
          canFeature={featuredCount < WORK_ITEM_LIMITS.featuredMax}
          onSubmit={(input) =>
            add.mutate(input, {
              onSuccess: () => {
                saved();
                setAddKind(null);
              },
            })
          }
          pending={add.isPending || upload.isPending}
          error={
            add.isError
              ? add.error instanceof Error
                ? add.error.message
                : workEditor.failed
              : null
          }
          upload={upload}
        />
      ) : null}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent title={workEditor.importTitle}>
          <p className="mt-1 mb-3 text-[13px] text-muted-foreground">{workEditor.importHint}</p>
          {importable.data?.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{workEditor.importEmpty}</p>
          ) : (
            <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
              {(importable.data ?? []).map((contract) => (
                <li
                  key={contract.contractId}
                  className="flex items-center gap-3 rounded-xl border border-border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-foreground">
                      {contract.jobTitle}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {contract.clientName}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={contract.imported || add.isPending}
                    onClick={() =>
                      add.mutate(
                        {
                          kind: SampleKind.CAMPAIGN,
                          title: contract.jobTitle,
                          brandName: contract.clientName,
                          contractId: contract.contractId,
                          isFeatured: false,
                        },
                        { onSuccess: saved },
                      )
                    }
                  >
                    {contract.imported ? workEditor.imported : workEditor.importOne}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/** Add form for one kind: the shared fields plus the kind's own media/link input. */
function AddDialog({
  kind,
  onClose,
  onSubmit,
  canFeature,
  pending,
  error,
  upload,
}: {
  kind: AddKind;
  onClose: () => void;
  onSubmit: (input: WorkItemInput) => void;
  canFeature: boolean;
  pending: boolean;
  error: string | null;
  upload: ReturnType<typeof useImageUpload>;
}) {
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [url, setUrl] = useState("");
  const [views, setViews] = useState("");
  const [likes, setLikes] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [featured, setFeatured] = useState(false);
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [thumbId, setThumbId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const pickImage = (file: File | undefined, slot: "media" | "thumb") => {
    if (!file) return;
    upload.mutate(
      { file, purpose: "SAMPLE" },
      {
        onSuccess: (media) => {
          if (slot === "media") setMediaId(media.id);
          else setThumbId(media.id);
        },
      },
    );
  };

  const submit = () => {
    setLocalError(null);
    const common = {
      title: title.trim(),
      brandName: brand.trim() || null,
      category: category.trim() || null,
      metrics:
        views || likes
          ? {
              ...(views ? { views: Number(views) } : {}),
              ...(likes ? { likes: Number(likes) } : {}),
            }
          : null,
      publishedAt: publishedAt || null,
      isFeatured: featured,
    };
    if (!common.title) {
      setLocalError(workEditor.titleRequired);
      return;
    }
    if (kind === "IMAGE") {
      if (!mediaId) {
        setLocalError(workEditor.imageRequired);
        return;
      }
      onSubmit({ kind: "IMAGE", mediaId, ...common });
      return;
    }
    if (kind === "CAMPAIGN") {
      onSubmit({
        kind: "CAMPAIGN",
        url: url.trim() || null,
        thumbnailMediaId: thumbId,
        ...common,
      });
      return;
    }
    if (!url.trim()) {
      setLocalError(workEditor.linkRequired);
      return;
    }
    onSubmit({ kind, url: url.trim(), thumbnailMediaId: thumbId, ...common });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent title={workEditor.add(workEditor.kinds[kind] ?? kind)}>
        <form
          className="mt-2 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div>
            <FieldLabel htmlFor="wk-title">{workEditor.fieldTitle}</FieldLabel>
            <Input
              id="wk-title"
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          {kind === "IMAGE" ? (
            <div>
              <FieldLabel htmlFor="wk-image">{workEditor.fieldImage}</FieldLabel>
              <Input
                id="wk-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => pickImage(event.target.files?.[0], "media")}
              />
              {mediaId ? (
                <p className="mt-1 text-[12px] text-success">{workEditor.imageReady}</p>
              ) : null}
            </div>
          ) : (
            <>
              <div>
                <FieldLabel htmlFor="wk-url">
                  {kind === "CAMPAIGN" ? workEditor.fieldUrlOptional : workEditor.fieldUrl}
                </FieldLabel>
                <Input
                  id="wk-url"
                  type="url"
                  value={url}
                  placeholder="https://www.instagram.com/reel/…"
                  onChange={(event) => setUrl(event.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="wk-thumb">{workEditor.fieldThumb}</FieldLabel>
                <Input
                  id="wk-thumb"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => pickImage(event.target.files?.[0], "thumb")}
                />
                {thumbId ? (
                  <p className="mt-1 text-[12px] text-success">{workEditor.imageReady}</p>
                ) : null}
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="wk-brand">{workEditor.fieldBrand}</FieldLabel>
              <Input
                id="wk-brand"
                value={brand}
                maxLength={80}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="wk-category">{workEditor.fieldCategory}</FieldLabel>
              <Input
                id="wk-category"
                value={category}
                maxLength={40}
                placeholder="Food"
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="wk-views">{workEditor.fieldViews}</FieldLabel>
              <Input
                id="wk-views"
                type="number"
                min={0}
                value={views}
                onChange={(e) => setViews(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="wk-likes">{workEditor.fieldLikes}</FieldLabel>
              <Input
                id="wk-likes"
                type="number"
                min={0}
                value={likes}
                onChange={(e) => setLikes(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="wk-date">{workEditor.fieldDate}</FieldLabel>
              <Input
                id="wk-date"
                type="date"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
              />
            </div>
            <label className="flex items-end gap-2 pb-2 text-[13px] font-medium text-foreground">
              <input
                type="checkbox"
                checked={featured}
                disabled={!canFeature && !featured}
                onChange={(event) => setFeatured(event.target.checked)}
                className="size-4 accent-primary"
              />
              {workEditor.fieldFeatured}
            </label>
          </div>

          {(localError ?? error) ? <FieldError>{localError ?? error}</FieldError> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {workEditor.cancel}
            </Button>
            <Button type="submit" loading={pending}>
              {workEditor.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Rebuilds the create input for undo; items whose media we cannot re-reference stay deleted. */
function toInput(item: CreatorSampleView): WorkItemInput | null {
  const common = {
    title: item.title ?? "Untitled",
    brandName: item.brandName,
    category: item.category,
    metrics: item.metrics,
    publishedAt: item.publishedAt,
    isFeatured: item.isFeatured,
    contractId: item.contractId,
  };
  if (item.kind === "IMAGE") {
    return item.media ? { kind: "IMAGE", mediaId: item.media.id, ...common } : null;
  }
  if (item.kind === "CAMPAIGN") {
    return {
      kind: "CAMPAIGN",
      url: item.url,
      platform: item.platform,
      thumbnailMediaId: item.thumbnail?.id ?? null,
      ...common,
    };
  }
  if (!item.url) return null;
  return {
    kind: item.kind,
    url: item.url,
    thumbnailMediaId: item.thumbnail?.id ?? null,
    ...common,
  };
}
