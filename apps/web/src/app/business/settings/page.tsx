"use client";

import { updateBusinessSchema, type UpdateBusinessInput } from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessMe, useUpdateBusiness } from "@/lib/api/business";
import { useLookups } from "@/lib/api/lookups";

import { businessSettingsCopy } from "../copy";

const NO_CITY = "none";

export default function BusinessSettingsPage() {
  const { data: business, isLoading } = useBusinessMe();
  const { data: lookups } = useLookups();
  const update = useUpdateBusiness();

  if (isLoading || !business) {
    return (
      <div className="mx-auto max-w-xl">
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-5 font-display text-[22px] leading-7 font-bold text-foreground">
        {businessSettingsCopy.title}
      </h1>
      <Card>
        <CardContent className="p-5">
          <SettingsForm initial={business} lookupsCities={lookups?.cities} onSaved={update} />
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsForm({
  initial,
  lookupsCities,
  onSaved,
}: {
  initial: {
    businessName: string | null;
    category: string | null;
    city: { id: string } | null;
    gstin: string | null;
  };
  lookupsCities: { id: string; name: string }[] | undefined;
  onSaved: ReturnType<typeof useUpdateBusiness>;
}) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateBusinessSchema),
    mode: "onTouched",
    defaultValues: {
      businessName: initial.businessName ?? "",
      category: initial.category ?? "",
      cityId: initial.city?.id ?? null,
      gstin: initial.gstin ?? null,
    },
  });
  // useWatch, not useForm's own `watch()` (react-hooks/incompatible-library) — see jobs/new/page.tsx.
  const cityId = useWatch({ control, name: "cityId" });

  const onSubmit = (values: UpdateBusinessInput) => {
    onSaved.mutate(values, {
      onSuccess: () => {
        toast.success(businessSettingsCopy.success);
      },
      onError: () => {
        toast.error(businessSettingsCopy.error);
      },
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div>
        <FieldLabel htmlFor="businessName">{businessSettingsCopy.nameLabel}</FieldLabel>
        <Input
          id="businessName"
          aria-invalid={errors.businessName ? true : undefined}
          {...register("businessName")}
        />
        {errors.businessName ? <FieldError>{errors.businessName.message}</FieldError> : null}
      </div>
      <div>
        <FieldLabel htmlFor="category">{businessSettingsCopy.categoryLabel}</FieldLabel>
        <Input
          id="category"
          placeholder={businessSettingsCopy.categoryPlaceholder}
          aria-invalid={errors.category ? true : undefined}
          {...register("category")}
        />
        {errors.category ? <FieldError>{errors.category.message}</FieldError> : null}
      </div>
      <div>
        <FieldLabel htmlFor="cityId">{businessSettingsCopy.cityLabel}</FieldLabel>
        <Select
          value={cityId ?? NO_CITY}
          onValueChange={(value) => {
            setValue("cityId", value === NO_CITY ? null : value);
          }}
        >
          <SelectTrigger id="cityId">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CITY}>{businessSettingsCopy.anyCity}</SelectItem>
            {lookupsCities?.map((city) => (
              <SelectItem key={city.id} value={city.id}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <FieldLabel htmlFor="gstin">{businessSettingsCopy.gstinLabel}</FieldLabel>
        <Input id="gstin" aria-invalid={errors.gstin ? true : undefined} {...register("gstin")} />
        {errors.gstin ? <FieldError>{errors.gstin.message}</FieldError> : null}
      </div>
      <Button type="submit" loading={onSaved.isPending} className="self-start">
        {businessSettingsCopy.save}
      </Button>
    </form>
  );
}
