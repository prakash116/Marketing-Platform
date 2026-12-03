"use client";

import {
  createJobSchema,
  Deliverable,
  deliverableLabel,
  type CreateJobInput,
} from "@aurevia/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateJob } from "@/lib/api/business";
import { useLookups } from "@/lib/api/lookups";
import { cn } from "@/lib/utils";

import { jobFormCopy } from "../../copy";

import type { Route } from "next";

const ANY_CITY = "any";
const deliverableOptions = Object.values(Deliverable).filter((d) => d !== "CUSTOM");

export default function NewJobPage() {
  const router = useRouter();
  const { data: lookups } = useLookups();
  const createJob = useCreateJob();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createJobSchema),
    mode: "onTouched",
    defaultValues: {
      deliverables: [],
      creatorTypeIds: [],
      categoryIds: [],
      creatorsNeeded: 1,
      cityId: null,
    },
  });
  // useWatch, not useForm's own `watch()`: the latter is a function identity React Compiler
  // cannot safely memoize (react-hooks/incompatible-library).
  const deliverables = useWatch({ control, name: "deliverables" });
  const cityId = useWatch({ control, name: "cityId" });

  const toggleDeliverable = (value: Deliverable) => {
    const next = deliverables.includes(value)
      ? deliverables.filter((d) => d !== value)
      : [...deliverables, value];
    setValue("deliverables", next, { shouldValidate: true });
  };

  const onSubmit = (values: CreateJobInput) => {
    createJob.mutate(values, {
      onSuccess: (response) => {
        toast.success(jobFormCopy.success);
        router.push(`/business/jobs/${response.data.id}` as Route);
      },
      onError: () => {
        toast.error(jobFormCopy.error);
      },
    });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 font-display text-[22px] leading-7 font-bold text-foreground">
        {jobFormCopy.title}
      </h1>

      <Card>
        <CardContent className="p-5">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div>
              <FieldLabel htmlFor="title">{jobFormCopy.titleLabel}</FieldLabel>
              <Input
                id="title"
                placeholder={jobFormCopy.titlePlaceholder}
                aria-invalid={errors.title ? true : undefined}
                {...register("title")}
              />
              {errors.title ? <FieldError>{errors.title.message}</FieldError> : null}
            </div>

            <div>
              <FieldLabel htmlFor="description">{jobFormCopy.descriptionLabel}</FieldLabel>
              <Textarea
                id="description"
                placeholder={jobFormCopy.descriptionPlaceholder}
                aria-invalid={errors.description ? true : undefined}
                {...register("description")}
              />
              {errors.description ? <FieldError>{errors.description.message}</FieldError> : null}
            </div>

            <fieldset>
              <legend className="mb-1.5 text-[13px] leading-5 font-semibold text-foreground">
                {jobFormCopy.deliverablesLabel}
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {deliverableOptions.map((value) => {
                  const checked = deliverables.includes(value);
                  return (
                    <label
                      key={value}
                      className={cn(
                        "flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card px-2 text-[13px] font-medium text-text-secondary",
                        "transition-colors duration-150 hover:bg-muted",
                        checked && "border-primary bg-primary-soft text-primary-soft-foreground",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          toggleDeliverable(value);
                        }}
                        className="sr-only"
                      />
                      {deliverableLabel(value)}
                    </label>
                  );
                })}
              </div>
              {errors.deliverables ? <FieldError>{errors.deliverables.message}</FieldError> : null}
            </fieldset>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="budgetMinPaise">{jobFormCopy.budgetMinLabel}</FieldLabel>
                <Input
                  id="budgetMinPaise"
                  type="number"
                  inputMode="numeric"
                  aria-invalid={errors.budgetMinPaise ? true : undefined}
                  {...register("budgetMinPaise", {
                    setValueAs: (v: string) => Math.round(Number(v) * 100),
                  })}
                />
                {errors.budgetMinPaise ? (
                  <FieldError>{errors.budgetMinPaise.message}</FieldError>
                ) : null}
              </div>
              <div>
                <FieldLabel htmlFor="budgetMaxPaise">{jobFormCopy.budgetMaxLabel}</FieldLabel>
                <Input
                  id="budgetMaxPaise"
                  type="number"
                  inputMode="numeric"
                  aria-invalid={errors.budgetMaxPaise ? true : undefined}
                  {...register("budgetMaxPaise", {
                    setValueAs: (v: string) => Math.round(Number(v) * 100),
                  })}
                />
                {errors.budgetMaxPaise ? (
                  <FieldError>{errors.budgetMaxPaise.message}</FieldError>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="applyBy">{jobFormCopy.applyByLabel}</FieldLabel>
                <Input
                  id="applyBy"
                  type="date"
                  aria-invalid={errors.applyBy ? true : undefined}
                  {...register("applyBy")}
                />
                {errors.applyBy ? <FieldError>{errors.applyBy.message}</FieldError> : null}
              </div>
              <div>
                <FieldLabel htmlFor="deliverBy">{jobFormCopy.deliverByLabel}</FieldLabel>
                <Input
                  id="deliverBy"
                  type="date"
                  aria-invalid={errors.deliverBy ? true : undefined}
                  {...register("deliverBy")}
                />
                {errors.deliverBy ? <FieldError>{errors.deliverBy.message}</FieldError> : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="creatorsNeeded">{jobFormCopy.creatorsNeededLabel}</FieldLabel>
                <Input
                  id="creatorsNeeded"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  {...register("creatorsNeeded", { valueAsNumber: true })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="cityId">{jobFormCopy.cityLabel}</FieldLabel>
                <Select
                  value={cityId ?? ANY_CITY}
                  onValueChange={(value) => {
                    setValue("cityId", value === ANY_CITY ? null : value);
                  }}
                >
                  <SelectTrigger id="cityId">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY_CITY}>{jobFormCopy.anyCity}</SelectItem>
                    {lookups?.cities.map((city) => (
                      <SelectItem key={city.id} value={city.id}>
                        {city.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" loading={createJob.isPending} className="self-start">
              {jobFormCopy.submit}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
