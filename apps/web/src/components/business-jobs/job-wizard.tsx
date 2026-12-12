"use client";

import {
  DELIVERABLES,
  formatINR,
  formatISTDate,
  JOB_LIMITS,
  type BusinessJobDetail,
} from "@aurevia/shared";
import { ImagePlus, Loader2, Minus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { WizardShell } from "@/components/onboarding/wizard-shell";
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
import { useCreateJob, useJobAction, useUpdateJob } from "@/lib/api/business";
import { ApiError } from "@/lib/api/client";
import { useLookups } from "@/lib/api/lookups";
import { useImageUpload } from "@/lib/api/media";
import {
  emptyJobWizard,
  endOfIstDay,
  firstInvalidStep,
  JOB_WIZARD_STEPS,
  jobWizardFromDetail,
  MAX_CATEGORIES,
  toJobInput,
  validateJobStep,
  type JobWizardErrors,
  type JobWizardValues,
} from "@/lib/job-wizard";
import { cn } from "@/lib/utils";

import { jobWizardCopy as copy } from "./copy";

import type { Route } from "next";

const ANY_CITY = "any";
const deliverableOptions = DELIVERABLES.filter((d) => d.value !== "CUSTOM");

const chipClass = (active: boolean) =>
  cn(
    "inline-flex min-h-10 items-center justify-center rounded-lg border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "border-primary bg-primary-soft text-primary-soft-foreground"
      : "border-input bg-card text-text-secondary hover:bg-muted hover:text-foreground",
  );

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {error ? (
        <FieldError id={id ? `${id}-error` : undefined}>{error}</FieldError>
      ) : hint ? (
        <p className="text-[12px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function ChipGroup({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[13px] font-semibold text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : hint ? (
        <p className="text-[12px] text-muted-foreground">{hint}</p>
      ) : null}
    </fieldset>
  );
}

function toggle<T>(list: T[], value: T, max = Infinity): T[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : list.length >= max
      ? list
      : [...list, value];
}

/**
 * Five-step job form: basics -> deliverables & creator type -> budget & dates -> reference
 * files -> review. `job` switches it to edit mode (PATCH, plus publish for a draft).
 */
export function JobWizard({ job }: { job?: BusinessJobDetail }) {
  const router = useRouter();
  const { data: lookups } = useLookups();
  const createJob = useCreateJob();
  const updateJob = useUpdateJob(job?.id ?? "");
  const jobAction = useJobAction();
  const upload = useImageUpload();
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const [values, setValues] = useState<JobWizardValues>(() =>
    job ? jobWizardFromDetail(job) : emptyJobWizard(),
  );
  const [step, setStep] = useState(job ? JOB_WIZARD_STEPS.length - 1 : 0);
  const [errors, setErrors] = useState<JobWizardErrors>({});
  const [saving, setSaving] = useState<"draft" | "publish" | "save" | null>(null);

  const stepKey = JOB_WIZARD_STEPS[step] ?? "basics";
  const set = <K extends keyof JobWizardValues>(key: K, value: JobWizardValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const err = (key: keyof JobWizardValues) => {
    const code = errors[key];
    return code ? copy.errors[code] : undefined;
  };

  const goTo = (index: number) => {
    setErrors({});
    setStep(index);
    // Move focus to the new step's heading so keyboard/screen-reader users follow along.
    requestAnimationFrame(() => heading.current?.focus());
  };

  const next = () => {
    const stepErrors = validateJobStep(stepKey, values);
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      return;
    }
    goTo(step + 1);
  };

  const fail = (error: unknown) =>
    toast.error(error instanceof ApiError ? error.message : copy.failed);

  const submit = async (mode: "draft" | "publish" | "save") => {
    const invalid = firstInvalidStep(values);
    if (invalid) {
      goTo(JOB_WIZARD_STEPS.indexOf(invalid));
      setErrors(validateJobStep(invalid, values));
      return;
    }
    const input = toJobInput(values);
    setSaving(mode);
    try {
      if (!job) {
        const created = await createJob.mutateAsync({ ...input, saveAsDraft: mode === "draft" });
        toast.success(mode === "draft" ? copy.draftSaved : copy.published);
        router.push(`/business/jobs/${created.data.id}` as Route);
        return;
      }
      await updateJob.mutateAsync(input);
      if (mode === "publish") {
        await jobAction.mutateAsync({ id: job.id, action: "publish" });
        toast.success(copy.published);
      } else {
        toast.success(copy.updated);
      }
      router.push(`/business/jobs/${job.id}` as Route);
    } catch (error) {
      fail(error);
    } finally {
      setSaving(null);
    }
  };

  const addFile = (file: File) =>
    upload.mutate(
      { file, purpose: "SAMPLE" },
      {
        onSuccess: (media) =>
          set("referenceFiles", [
            ...values.referenceFiles,
            { id: media.id, url: media.thumbUrl ?? media.url },
          ]),
        onError: () => toast.error(copy.uploadFailed),
      },
    );

  const cityName = lookups?.cities.find((c) => c.id === values.cityId)?.name;
  const names = (ids: string[], list: { id: string; name: string }[] | undefined) =>
    ids.map((id) => list?.find((x) => x.id === id)?.name ?? "…").join(", ");

  const stepTitle = {
    basics: copy.basicsTitle,
    deliverables: copy.deliverablesTitle,
    budget: copy.budgetTitle,
    files: copy.filesTitle,
    review: copy.reviewTitle,
  }[stepKey];
  const stepHint = {
    basics: copy.basicsHint,
    deliverables: undefined,
    budget: copy.budgetHint,
    files: copy.filesHint(JOB_LIMITS.referenceMediaMax),
    review: copy.reviewHint,
  }[stepKey];

  const reviewRow = (label: string, target: number, content: ReactNode) => (
    <div className="flex items-start justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <div className="mt-1 text-[14px] text-foreground">{content}</div>
      </div>
      <Button variant="link" size="sm" onClick={() => goTo(target)}>
        {copy.edit}
        <span className="sr-only"> {label}</span>
      </Button>
    </div>
  );

  return (
    <WizardShell
      title={job ? copy.editTitle : copy.newTitle}
      steps={JOB_WIZARD_STEPS.map((key) => ({ key, label: copy.steps[key] }))}
      current={step}
      onJump={goTo}
    >
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div>
            <h2
              ref={heading}
              tabIndex={-1}
              className="text-[17px] font-semibold text-foreground outline-none"
            >
              {stepTitle}
            </h2>
            {stepHint ? <p className="mt-1 text-[13px] text-muted-foreground">{stepHint}</p> : null}
          </div>

          {stepKey === "basics" ? (
            <>
              <Field id="job-title" label={copy.titleLabel} error={err("title")}>
                <Input
                  id="job-title"
                  value={values.title}
                  maxLength={JOB_LIMITS.titleMax}
                  placeholder={copy.titlePlaceholder}
                  aria-invalid={errors.title ? true : undefined}
                  aria-describedby={errors.title ? "job-title-error" : undefined}
                  onChange={(e) => set("title", e.target.value)}
                />
              </Field>
              <Field
                id="job-description"
                label={copy.descriptionLabel}
                error={err("description")}
                hint={copy.charCount(values.description.length, JOB_LIMITS.descriptionMax)}
              >
                <Textarea
                  id="job-description"
                  rows={6}
                  value={values.description}
                  maxLength={JOB_LIMITS.descriptionMax}
                  placeholder={copy.descriptionPlaceholder}
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={errors.description ? "job-description-error" : undefined}
                  onChange={(e) => set("description", e.target.value)}
                />
              </Field>
              <ChipGroup label={copy.categoriesLabel} hint={copy.categoriesHint(MAX_CATEGORIES)}>
                {(lookups?.categories ?? []).map((c) => {
                  const active = values.categoryIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active}
                      disabled={!active && values.categoryIds.length >= MAX_CATEGORIES}
                      className={cn(chipClass(active), "disabled:opacity-50")}
                      onClick={() =>
                        set("categoryIds", toggle(values.categoryIds, c.id, MAX_CATEGORIES))
                      }
                    >
                      {c.name}
                    </button>
                  );
                })}
              </ChipGroup>
              <Field id="job-city" label={copy.cityLabel}>
                <Select
                  value={values.cityId ?? ANY_CITY}
                  onValueChange={(v) => set("cityId", v === ANY_CITY ? null : v)}
                >
                  <SelectTrigger id="job-city">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY_CITY}>{copy.anyCity}</SelectItem>
                    {(lookups?.cities ?? []).map((city) => (
                      <SelectItem key={city.id} value={city.id}>
                        {city.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </>
          ) : null}

          {stepKey === "deliverables" ? (
            <>
              <ChipGroup label={copy.deliverablesLabel} error={err("deliverables")}>
                {deliverableOptions.map((d) => {
                  const active = values.deliverables.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-pressed={active}
                      className={chipClass(active)}
                      onClick={() => set("deliverables", toggle(values.deliverables, d.value, 10))}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </ChipGroup>
              <ChipGroup label={copy.creatorTypesLabel} hint={copy.creatorTypesHint}>
                {(lookups?.creatorTypes ?? []).map((t) => {
                  const active = values.creatorTypeIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      className={chipClass(active)}
                      onClick={() => set("creatorTypeIds", toggle(values.creatorTypeIds, t.id, 10))}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </ChipGroup>
              <Field
                id="job-creators"
                label={copy.creatorsNeededLabel}
                hint={copy.creatorsNeededHint}
                error={err("creatorsNeeded")}
              >
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={copy.decrease}
                    disabled={values.creatorsNeeded <= 1}
                    onClick={() => set("creatorsNeeded", Math.max(1, values.creatorsNeeded - 1))}
                  >
                    <Minus aria-hidden="true" />
                  </Button>
                  <Input
                    id="job-creators"
                    inputMode="numeric"
                    className="w-20 text-center tabular-nums"
                    value={String(values.creatorsNeeded)}
                    onChange={(e) =>
                      set("creatorsNeeded", Number(e.target.value.replace(/\D/g, "")) || 0)
                    }
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={copy.increase}
                    disabled={values.creatorsNeeded >= 50}
                    onClick={() => set("creatorsNeeded", Math.min(50, values.creatorsNeeded + 1))}
                  >
                    <Plus aria-hidden="true" />
                  </Button>
                </div>
              </Field>
            </>
          ) : null}

          {stepKey === "budget" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="job-budget-min" label={copy.budgetMinLabel} error={err("budgetMin")}>
                  <Input
                    id="job-budget-min"
                    inputMode="numeric"
                    placeholder="5,000"
                    value={values.budgetMin}
                    aria-invalid={errors.budgetMin ? true : undefined}
                    aria-describedby={errors.budgetMin ? "job-budget-min-error" : undefined}
                    onChange={(e) => set("budgetMin", e.target.value)}
                  />
                </Field>
                <Field id="job-budget-max" label={copy.budgetMaxLabel} error={err("budgetMax")}>
                  <Input
                    id="job-budget-max"
                    inputMode="numeric"
                    placeholder="15,000"
                    value={values.budgetMax}
                    aria-invalid={errors.budgetMax ? true : undefined}
                    aria-describedby={errors.budgetMax ? "job-budget-max-error" : undefined}
                    onChange={(e) => set("budgetMax", e.target.value)}
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="job-apply-by"
                  label={copy.applyByLabel}
                  hint={copy.applyByHint}
                  error={err("applyBy")}
                >
                  <Input
                    id="job-apply-by"
                    type="date"
                    value={values.applyBy}
                    aria-invalid={errors.applyBy ? true : undefined}
                    aria-describedby={errors.applyBy ? "job-apply-by-error" : undefined}
                    onChange={(e) => set("applyBy", e.target.value)}
                  />
                </Field>
                <Field
                  id="job-deliver-by"
                  label={copy.deliverByLabel}
                  hint={copy.deliverByHint}
                  error={err("deliverBy")}
                >
                  <Input
                    id="job-deliver-by"
                    type="date"
                    value={values.deliverBy}
                    min={values.applyBy || undefined}
                    aria-invalid={errors.deliverBy ? true : undefined}
                    aria-describedby={errors.deliverBy ? "job-deliver-by-error" : undefined}
                    onChange={(e) => set("deliverBy", e.target.value)}
                  />
                </Field>
              </div>
            </>
          ) : null}

          {stepKey === "files" ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {values.referenceFiles.map((file, i) => (
                <li
                  key={file.id}
                  className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                >
                  {file.url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- media CDN URL
                    <img
                      src={file.url}
                      alt={copy.fileAlt(i + 1)}
                      className="size-full object-cover"
                    />
                  ) : null}
                  <button
                    type="button"
                    aria-label={copy.removeFile(i + 1)}
                    onClick={() =>
                      set(
                        "referenceFiles",
                        values.referenceFiles.filter((f) => f.id !== file.id),
                      )
                    }
                    className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
              {values.referenceFiles.length < JOB_LIMITS.referenceMediaMax ? (
                <li>
                  <button
                    type="button"
                    disabled={upload.isPending}
                    onClick={() => fileInput.current?.click()}
                    className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-card text-[13px] font-medium text-text-secondary outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    {upload.isPending ? (
                      <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="size-6" aria-hidden="true" />
                    )}
                    {upload.isPending ? copy.uploading : copy.addFile}
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) addFile(file);
                    }}
                  />
                </li>
              ) : null}
            </ul>
          ) : null}

          {stepKey === "review" ? (
            <div className="flex flex-col">
              {reviewRow(
                copy.steps.basics,
                0,
                <>
                  <p className="font-semibold">{values.title}</p>
                  <p className="mt-1 line-clamp-3 text-[13px] whitespace-pre-line text-text-secondary">
                    {values.description}
                  </p>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {(values.categoryIds.length
                      ? names(values.categoryIds, lookups?.categories)
                      : copy.noNiche) +
                      " · " +
                      (cityName ?? copy.remote)}
                  </p>
                </>,
              )}
              {reviewRow(
                copy.steps.deliverables,
                1,
                <>
                  <p>
                    {values.deliverables
                      .map((d) => deliverableOptions.find((o) => o.value === d)?.label ?? d)
                      .join(", ")}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {(values.creatorTypeIds.length
                      ? names(values.creatorTypeIds, lookups?.creatorTypes)
                      : copy.anyType) +
                      " · " +
                      copy.creators(values.creatorsNeeded)}
                  </p>
                </>,
              )}
              {reviewRow(
                copy.steps.budget,
                2,
                (() => {
                  const input = toJobInput(values);
                  return (
                    <>
                      <p className="tabular-nums">
                        {formatINR(input.budgetMinPaise)} – {formatINR(input.budgetMaxPaise)}{" "}
                        <span className="text-muted-foreground">{copy.perCreator}</span>
                      </p>
                      <p className="text-[13px] text-muted-foreground">
                        {copy.applyByShort(formatISTDate(endOfIstDay(values.applyBy)))} ·{" "}
                        {copy.deliverByShort(formatISTDate(endOfIstDay(values.deliverBy)))}
                      </p>
                    </>
                  );
                })(),
              )}
              {reviewRow(
                copy.steps.files,
                3,
                values.referenceFiles.length ? (
                  <ul className="flex flex-wrap gap-2">
                    {values.referenceFiles.map((f, i) => (
                      <li
                        key={f.id}
                        className="size-14 overflow-hidden rounded-lg border border-border bg-muted"
                      >
                        {f.url ? (
                          // eslint-disable-next-line @next/next/no-img-element -- media CDN URL
                          <img
                            src={f.url}
                            alt={copy.fileAlt(i + 1)}
                            className="size-full object-cover"
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-muted-foreground">{copy.noFiles}</p>
                ),
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          onClick={() =>
            step === 0
              ? router.push(job ? `/business/jobs/${job.id}` : "/business/jobs")
              : goTo(step - 1)
          }
        >
          {step === 0 ? copy.cancel : copy.back}
        </Button>
        {stepKey !== "review" ? (
          <Button onClick={next} disabled={upload.isPending}>
            {copy.next}
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {!job ? (
              <>
                <Button
                  variant="secondary"
                  disabled={saving !== null}
                  onClick={() => void submit("draft")}
                >
                  {saving === "draft" ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {copy.saveDraft}
                </Button>
                <Button disabled={saving !== null} onClick={() => void submit("publish")}>
                  {saving === "publish" ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {copy.publish}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant={job.status === "DRAFT" ? "secondary" : "primary"}
                  disabled={saving !== null}
                  onClick={() => void submit("save")}
                >
                  {saving === "save" ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {copy.saveChanges}
                </Button>
                {job.status === "DRAFT" ? (
                  <Button disabled={saving !== null} onClick={() => void submit("publish")}>
                    {saving === "publish" ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : null}
                    {copy.saveAndPublish}
                  </Button>
                ) : null}
              </>
            )}
          </div>
        )}
      </div>
    </WizardShell>
  );
}
