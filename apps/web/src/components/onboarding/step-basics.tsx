"use client";

import { CREATOR_LIMITS, MediaPurpose } from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera } from "lucide-react";
import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateCreator } from "@/lib/api/creator";
import { useLookups } from "@/lib/api/lookups";
import { useImageUpload } from "@/lib/api/media";

import { onboardingCopy } from "./copy";

import type { CreatorMe } from "@aurevia/shared";

const schema = z.object({
  displayName: z.string().trim().min(2).max(CREATOR_LIMITS.displayNameMax),
  bio: z.string().trim().max(CREATOR_LIMITS.bioMax).optional(),
  cityId: z.string().min(1, "Select your city"),
  languages: z.array(z.string()).min(1, "Pick at least one language"),
});
type FormValues = z.infer<typeof schema>;

export function StepBasics({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const { data: lookups } = useLookups();
  const update = useUpdateCreator();
  const upload = useImageUpload();
  const fileInput = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      displayName: me.displayName ?? "",
      bio: me.bio ?? "",
      cityId: me.city?.id ?? "",
      languages: me.languages,
    },
  });
  // useWatch (not the `watch` function useForm returns) — the latter is incompatible with the
  // React Compiler's memoization and gets flagged by react-hooks/incompatible-library.
  const cityId = useWatch({ control, name: "cityId" });
  const languages = useWatch({ control, name: "languages" });

  const avatarUrl = me.avatar?.url ?? null;

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    upload.mutate(
      { file, purpose: MediaPurpose.AVATAR },
      {
        onSuccess: (media) => {
          update.mutate(
            { avatarMediaId: media.id },
            { onError: () => toast.error("Couldn't save your photo. Please try again.") },
          );
        },
        onError: () => toast.error("Upload failed. Please try again."),
      },
    );
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => {
        update.mutate(
          {
            displayName: values.displayName,
            bio: values.bio || null,
            cityId: values.cityId,
            languages: values.languages,
          },
          {
            onSuccess: onDone,
            onError: () => toast.error("Couldn't save. Please check the form and try again."),
          },
        );
      })}
      className="flex flex-col gap-5"
    >
      <div>
        <p className="mb-2 text-[13px] font-semibold text-foreground">
          {onboardingCopy.basics.avatarLabel}
        </p>
        <div className="flex items-center gap-4">
          <Avatar className="size-20">
            <AvatarImage src={avatarUrl ?? undefined} alt="" />
            <AvatarFallback>
              <Camera className="size-6 text-primary" aria-hidden="true" />
            </AvatarFallback>
          </Avatar>
          <div>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                onPickFile(event.target.files?.[0]);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              loading={upload.isPending}
              onClick={() => fileInput.current?.click()}
            >
              {upload.isPending
                ? onboardingCopy.basics.uploading
                : avatarUrl
                  ? onboardingCopy.basics.changePhoto
                  : onboardingCopy.basics.avatarLabel}
            </Button>
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              {onboardingCopy.basics.avatarHint}
            </p>
          </div>
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="displayName">{onboardingCopy.basics.displayName}</FieldLabel>
        <Input
          id="displayName"
          placeholder={onboardingCopy.basics.displayNamePlaceholder}
          aria-invalid={errors.displayName ? true : undefined}
          {...register("displayName")}
        />
        {errors.displayName ? <FieldError>{errors.displayName.message}</FieldError> : null}
      </div>

      <div>
        <FieldLabel htmlFor="bio">{onboardingCopy.basics.bio}</FieldLabel>
        <Textarea
          id="bio"
          placeholder={onboardingCopy.basics.bioPlaceholder}
          aria-invalid={errors.bio ? true : undefined}
          {...register("bio")}
        />
        {errors.bio ? <FieldError>{errors.bio.message}</FieldError> : null}
      </div>

      <div>
        <FieldLabel htmlFor="cityId">{onboardingCopy.basics.city}</FieldLabel>
        <Select
          value={cityId}
          onValueChange={(value) => setValue("cityId", value, { shouldValidate: true })}
        >
          <SelectTrigger id="cityId" aria-invalid={errors.cityId ? true : undefined}>
            <SelectValue placeholder={onboardingCopy.basics.cityPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {lookups?.cities.map((city) => (
              <SelectItem key={city.id} value={city.id}>
                {city.name}, {city.state}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.cityId ? <FieldError>{errors.cityId.message}</FieldError> : null}
      </div>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold text-foreground">
          {onboardingCopy.basics.languages}
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {lookups?.languages.map((language) => {
            const checked = languages.includes(language.code);
            return (
              <label
                key={language.code}
                className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-input bg-card text-[13px] font-medium text-text-secondary transition-colors duration-150 has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-soft-foreground"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => {
                    setValue(
                      "languages",
                      checked
                        ? languages.filter((code) => code !== language.code)
                        : [...languages, language.code],
                      { shouldValidate: true },
                    );
                  }}
                />
                {language.label}
              </label>
            );
          })}
        </div>
        {errors.languages ? <FieldError>{errors.languages.message}</FieldError> : null}
      </fieldset>

      <Button type="submit" size="lg" loading={update.isPending} className="mt-2">
        {update.isPending ? onboardingCopy.saving : onboardingCopy.next}
      </Button>
    </form>
  );
}
