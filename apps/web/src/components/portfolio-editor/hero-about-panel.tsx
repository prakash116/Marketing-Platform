"use client";

import {
  Availability,
  CREATOR_LIMITS,
  type AudienceInput,
  type CreatorMe,
  WorkMode,
} from "@aurevia/shared";
import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

import { heroPanelCopy } from "@/app/creator/portfolio/copy";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { env } from "@/config/env";
import { useUpdateCreator } from "@/lib/api/creator";
import { useImageUpload } from "@/lib/api/media";
import { useUpdatePortfolioProfile } from "@/lib/api/portfolio";
import { cn } from "@/lib/utils";

const unoptimized = env.NEXT_PUBLIC_APP_ENV === "development";

export interface HeroAboutPanelProps {
  me: CreatorMe;
  /** Bumps the shell's "Saved · …" status. */
  onSaved: () => void;
}

/**
 * Hero & About editor: cover and avatar uploads (the media pipeline crops to the
 * portfolio's aspect), headline, availability with a "free from" date, work modes and
 * the audience snapshot. One Save button for the text fields; uploads save on pick.
 */
export function HeroAboutPanel({ me, onSaved }: HeroAboutPanelProps) {
  const upload = useImageUpload();
  const updateBasics = useUpdateCreator();
  const saveProfile = useUpdatePortfolioProfile();

  const [headline, setHeadline] = useState(me.headline ?? "");
  const [availability, setAvailability] = useState(me.availability);
  const [availableFrom, setAvailableFrom] = useState(me.availableFrom ?? "");
  const [workModes, setWorkModes] = useState<WorkMode[]>(me.workModes);
  const [topCities, setTopCities] = useState(me.audience?.topCities.join(", ") ?? "");
  const [ageRange, setAgeRange] = useState(me.audience?.ageRange ?? "");
  const [female, setFemale] = useState(me.audience?.genderSplit?.female?.toString() ?? "");
  const [male, setMale] = useState(me.audience?.genderSplit?.male?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pendingSlot, setPendingSlot] = useState<"AVATAR" | "COVER" | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const slotRef = useRef<"AVATAR" | "COVER">("AVATAR");

  const pick = (slot: "AVATAR" | "COVER") => {
    slotRef.current = slot;
    fileInput.current?.click();
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const slot = slotRef.current;
    setPendingSlot(slot);
    upload.mutate(
      { file, purpose: slot },
      {
        onSuccess: (media) => {
          updateBasics.mutate(
            slot === "AVATAR" ? { avatarMediaId: media.id } : { coverMediaId: media.id },
            { onSuccess: onSaved, onSettled: () => setPendingSlot(null) },
          );
        },
        onError: () => setPendingSlot(null),
      },
    );
  };

  const toggleMode = (mode: WorkMode) => {
    setWorkModes((current) =>
      current.includes(mode) ? current.filter((m) => m !== mode) : [...current, mode],
    );
  };

  const submit = () => {
    setError(null);
    const genderSplit =
      female || male
        ? {
            ...(female ? { female: Number(female) } : {}),
            ...(male ? { male: Number(male) } : {}),
          }
        : null;
    const cities = topCities
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, CREATOR_LIMITS.audienceCitiesMax);
    const audience: AudienceInput | null =
      cities.length || ageRange.trim() || genderSplit
        ? { topCities: cities, ageRange: ageRange.trim() || null, genderSplit }
        : null;
    saveProfile.mutate(
      {
        headline: headline.trim() || null,
        availability,
        availableFrom: availability === "BUSY" ? availableFrom || null : null,
        workModes,
        audience,
      },
      {
        onSuccess: onSaved,
        onError: (err) => setError(err instanceof Error ? err.message : heroPanelCopy.failed),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{heroPanelCopy.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* Cover with the avatar overlapping, like the public hero. */}
        <div>
          <div className="relative h-32 overflow-hidden rounded-xl bg-primary-soft">
            {me.cover?.url ? (
              <Image
                src={me.cover.url}
                alt=""
                fill
                unoptimized={unoptimized}
                sizes="640px"
                className="object-cover"
              />
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              className="absolute right-3 bottom-3"
              loading={pendingSlot === "COVER"}
              onClick={() => pick("COVER")}
            >
              <ImagePlus aria-hidden="true" /> {heroPanelCopy.changeCover}
            </Button>
          </div>
          <div className="-mt-8 flex items-end gap-3 pl-4">
            <Avatar className="size-16 ring-4 ring-card">
              <AvatarImage src={me.avatar?.url ?? undefined} alt="" />
              <AvatarFallback>{me.displayName?.[0] ?? "?"}</AvatarFallback>
            </Avatar>
            <Button
              size="sm"
              variant="secondary"
              loading={pendingSlot === "AVATAR"}
              onClick={() => pick("AVATAR")}
            >
              {heroPanelCopy.changeAvatar}
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label={heroPanelCopy.fileLabel}
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {upload.isError ? <FieldError>{heroPanelCopy.uploadFailed}</FieldError> : null}
        </div>

        <div>
          <FieldLabel htmlFor="pf-headline">{heroPanelCopy.headline}</FieldLabel>
          <Input
            id="pf-headline"
            value={headline}
            maxLength={CREATOR_LIMITS.headlineMax}
            placeholder={heroPanelCopy.headlinePlaceholder}
            onChange={(event) => setHeadline(event.target.value)}
          />
          <p className="mt-1 text-right text-[11px] text-muted-foreground">
            {headline.length}/{CREATOR_LIMITS.headlineMax}
          </p>
        </div>

        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-foreground">
            {heroPanelCopy.availability}
          </legend>
          <div className="flex flex-wrap gap-2">
            {Object.values(Availability).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={availability === value}
                onClick={() => setAvailability(value)}
                className={cn(
                  "min-h-9 rounded-full border px-3.5 text-[13px] font-medium",
                  availability === value
                    ? "border-primary bg-primary-soft text-primary-soft-foreground"
                    : "border-border text-text-secondary hover:bg-muted",
                )}
              >
                {heroPanelCopy.availabilityLabels[value]}
              </button>
            ))}
          </div>
          {availability === "BUSY" ? (
            <div className="mt-3 max-w-56">
              <FieldLabel htmlFor="pf-available-from">{heroPanelCopy.availableFrom}</FieldLabel>
              <Input
                id="pf-available-from"
                type="date"
                value={availableFrom}
                onChange={(event) => setAvailableFrom(event.target.value)}
              />
            </div>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-foreground">
            {heroPanelCopy.workModes}
          </legend>
          <div className="flex flex-wrap gap-2">
            {Object.values(WorkMode).map((mode) => (
              <label
                key={mode}
                className={cn(
                  "flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium",
                  workModes.includes(mode)
                    ? "border-primary bg-primary-soft text-primary-soft-foreground"
                    : "border-border text-text-secondary hover:bg-muted",
                )}
              >
                <input
                  type="checkbox"
                  checked={workModes.includes(mode)}
                  onChange={() => toggleMode(mode)}
                  className="sr-only"
                />
                {heroPanelCopy.workModeLabels[mode]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-1 text-[13px] font-medium text-foreground">
            {heroPanelCopy.audience}{" "}
            <span className="font-normal text-muted-foreground">{heroPanelCopy.audienceNote}</span>
          </legend>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="pf-cities">{heroPanelCopy.topCities}</FieldLabel>
            <Input
              id="pf-cities"
              value={topCities}
              placeholder={heroPanelCopy.topCitiesPlaceholder}
              onChange={(event) => setTopCities(event.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="pf-age">{heroPanelCopy.ageRange}</FieldLabel>
            <Input
              id="pf-age"
              value={ageRange}
              maxLength={20}
              placeholder="18–24"
              onChange={(event) => setAgeRange(event.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <FieldLabel htmlFor="pf-female">{heroPanelCopy.women}</FieldLabel>
              <Input
                id="pf-female"
                type="number"
                min={0}
                max={100}
                value={female}
                onChange={(event) => setFemale(event.target.value)}
              />
            </div>
            <div className="flex-1">
              <FieldLabel htmlFor="pf-male">{heroPanelCopy.men}</FieldLabel>
              <Input
                id="pf-male"
                type="number"
                min={0}
                max={100}
                value={male}
                onChange={(event) => setMale(event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        {error ? <FieldError>{error}</FieldError> : null}
        <div className="flex justify-end">
          <Button onClick={submit} loading={saveProfile.isPending}>
            {heroPanelCopy.save}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
