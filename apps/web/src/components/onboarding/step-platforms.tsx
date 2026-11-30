"use client";

import { createPlatformSchema, formatFollowers, PLATFORMS } from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAddPlatform, useDeletePlatform } from "@/lib/api/creator";

import { onboardingCopy } from "./copy";

import type { CreatePlatformInput, CreatorMe } from "@aurevia/shared";

export function StepPlatforms({ me, onDone }: { me: CreatorMe; onDone: () => void }) {
  const addPlatform = useAddPlatform();
  const deletePlatform = useDeletePlatform();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<CreatePlatformInput>({
    resolver: zodResolver(createPlatformSchema),
    mode: "onTouched",
    defaultValues: { platform: "INSTAGRAM", handle: "", url: "", followers: 0 },
  });
  // useWatch, not the `watch` function useForm returns — see step-basics.tsx's comment.
  const platform = useWatch({ control, name: "platform" });

  return (
    <div className="flex flex-col gap-5">
      {me.platforms.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {me.platforms.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-foreground">
                  {item.platform} · @{item.handle}
                </p>
                <p className="text-[12px] text-muted-foreground">
                  {formatFollowers(item.followers)} followers
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.isPrimary ? <Badge variant="primary">Primary</Badge> : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={onboardingCopy.platforms.remove}
                  onClick={() => deletePlatform.mutate(item.id)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted-foreground">{onboardingCopy.platforms.empty}</p>
      )}

      <form
        noValidate
        onSubmit={handleSubmit((values) => {
          addPlatform.mutate(
            { ...values, isPrimary: me.platforms.length === 0 },
            {
              onSuccess: () =>
                reset({ platform: values.platform, handle: "", url: "", followers: 0 }),
              onError: () =>
                toast.error("Couldn't add that platform. Check the URL matches the platform."),
            },
          );
        })}
        className="flex flex-col gap-4 rounded-lg border border-border p-4"
      >
        <div>
          <FieldLabel htmlFor="platform">{onboardingCopy.platforms.platform}</FieldLabel>
          <Select
            value={platform}
            onValueChange={(value) =>
              setValue("platform", value as CreatePlatformInput["platform"])
            }
          >
            <SelectTrigger id="platform">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORMS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="handle">{onboardingCopy.platforms.handle}</FieldLabel>
          <Input
            id="handle"
            placeholder={onboardingCopy.platforms.handlePlaceholder}
            aria-invalid={errors.handle ? true : undefined}
            {...register("handle")}
          />
          {errors.handle ? <FieldError>{errors.handle.message}</FieldError> : null}
        </div>

        <div>
          <FieldLabel htmlFor="url">{onboardingCopy.platforms.url}</FieldLabel>
          <Input
            id="url"
            placeholder={onboardingCopy.platforms.urlPlaceholder}
            aria-invalid={errors.url ? true : undefined}
            {...register("url")}
          />
          {errors.url ? <FieldError>{errors.url.message}</FieldError> : null}
        </div>

        <div>
          <FieldLabel htmlFor="followers">{onboardingCopy.platforms.followers}</FieldLabel>
          <Input
            id="followers"
            type="number"
            min={0}
            aria-invalid={errors.followers ? true : undefined}
            {...register("followers", { valueAsNumber: true })}
          />
          {errors.followers ? <FieldError>{errors.followers.message}</FieldError> : null}
        </div>

        <Button type="submit" variant="secondary" loading={addPlatform.isPending}>
          <Plus aria-hidden="true" />
          {onboardingCopy.platforms.add}
        </Button>
      </form>

      <Button type="button" size="lg" disabled={me.platforms.length === 0} onClick={onDone}>
        {onboardingCopy.next}
      </Button>
    </div>
  );
}
