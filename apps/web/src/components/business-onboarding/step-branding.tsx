"use client";

import { BUSINESS_LIMITS, MediaPurpose, type BusinessProfileMe } from "@aurevia/shared";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePatchBusinessProfile } from "@/lib/api/business-profile";
import { useLookups } from "@/lib/api/lookups";

import { businessOnboardingCopy as copy } from "./copy";
import { ImagePicker } from "./image-picker";

/** Step 2: logo, cover, tagline, category and city. Images save as soon as they upload. */
export function StepBranding({
  profile,
  onDone,
}: {
  profile: BusinessProfileMe;
  onDone: () => void;
}) {
  const { data: lookups } = useLookups();
  const patch = usePatchBusinessProfile();
  const images = usePatchBusinessProfile();
  const [tagline, setTagline] = useState(profile.tagline ?? "");
  const [categoryId, setCategoryId] = useState(profile.category?.id ?? "");
  const [cityId, setCityId] = useState(profile.city?.id ?? "");
  const [submitted, setSubmitted] = useState(false);

  const saveImage = (field: "logoMediaId" | "coverMediaId") => (mediaId: string) => {
    images.mutate({ [field]: mediaId }, { onError: () => toast.error(copy.saveError) });
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (!categoryId || !cityId) return;
        const city = lookups?.cities.find((c) => c.id === cityId);
        patch.mutate(
          {
            tagline: tagline.trim() || null,
            categoryId,
            cityId,
            // Drives the CGST/SGST vs IGST split on invoices; billing can override it later.
            ...(city ? { state: city.state } : {}),
          },
          { onSuccess: onDone, onError: () => toast.error(copy.saveError) },
        );
      }}
    >
      <ImagePicker
        id="logo"
        label={copy.branding.logo}
        hint={copy.branding.logoHint}
        purpose={MediaPurpose.LOGO}
        url={profile.logoUrl}
        variant="logo"
        saving={images.isPending && images.variables.logoMediaId !== undefined}
        onUploaded={saveImage("logoMediaId")}
      />
      <ImagePicker
        id="cover"
        label={copy.branding.cover}
        hint={copy.branding.coverHint}
        purpose={MediaPurpose.COVER}
        url={profile.coverUrl}
        variant="cover"
        saving={images.isPending && images.variables.coverMediaId !== undefined}
        onUploaded={saveImage("coverMediaId")}
      />

      <div>
        <FieldLabel htmlFor="tagline">{copy.branding.tagline}</FieldLabel>
        <Input
          id="tagline"
          value={tagline}
          maxLength={BUSINESS_LIMITS.taglineMax}
          placeholder={copy.branding.taglinePlaceholder}
          onChange={(event) => setTagline(event.target.value)}
        />
        <p className="mt-1 text-right text-[12px] text-muted-foreground">
          {tagline.length}/{BUSINESS_LIMITS.taglineMax}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="categoryId">{copy.branding.category}</FieldLabel>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger
              id="categoryId"
              aria-invalid={submitted && !categoryId ? true : undefined}
            >
              <SelectValue placeholder={copy.branding.categoryPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {lookups?.categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {submitted && !categoryId ? (
            <FieldError>{copy.branding.categoryRequired}</FieldError>
          ) : null}
        </div>
        <div>
          <FieldLabel htmlFor="cityId">{copy.branding.city}</FieldLabel>
          <Select value={cityId} onValueChange={setCityId}>
            <SelectTrigger id="cityId" aria-invalid={submitted && !cityId ? true : undefined}>
              <SelectValue placeholder={copy.branding.cityPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {lookups?.cities.map((city) => (
                <SelectItem key={city.id} value={city.id}>
                  {city.name}, {city.state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {submitted && !cityId ? <FieldError>{copy.branding.cityRequired}</FieldError> : null}
        </div>
      </div>

      <Button type="submit" size="lg" loading={patch.isPending}>
        {patch.isPending ? copy.saving : copy.next}
      </Button>
    </form>
  );
}
