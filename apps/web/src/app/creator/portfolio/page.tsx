"use client";

import {
  PORTFOLIO_ACCENTS,
  type PortfolioSection,
  type PortfolioSectionKey,
} from "@aurevia/shared";
import { Check, Copy, ExternalLink, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { StepPlatforms } from "@/components/onboarding/step-platforms";
import { StepRates } from "@/components/onboarding/step-rates";
import { SECTION_LABELS } from "@/components/portfolio/sections";
import { ExperiencePanel } from "@/components/portfolio-editor/experience-panel";
import { HeroAboutPanel } from "@/components/portfolio-editor/hero-about-panel";
import { SectionList, Switch } from "@/components/portfolio-editor/section-list";
import { TrainingPanel } from "@/components/portfolio-editor/training-panel";
import { WorkPanel } from "@/components/portfolio-editor/work-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorMe } from "@/lib/api/creator";
import {
  usePortfolioScore,
  usePortfolioSettings,
  useUpdatePortfolioSettings,
} from "@/lib/api/portfolio";
import { cn } from "@/lib/utils";

import { editorCopy, ratesEditor, readOnlyPanels, socialEditor } from "./copy";

/**
 * Portfolio editor shell: section order/visibility on the left, the selected section's
 * panel on the right, and a top bar with Preview, Copy link, the completeness score and
 * the autosave status. Section content panels arrive with T22–T26; until each lands, its
 * panel points at where that data is edited today.
 */
export default function PortfolioEditorPage() {
  const me = useCreatorMe();
  const settings = usePortfolioSettings();
  const score = usePortfolioScore();
  const save = useUpdatePortfolioSettings();

  const [selected, setSelected] = useState<PortfolioSectionKey | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  // Local order so dragging feels instant; the server copy wins when it changes.
  const [sections, setSections] = useState<PortfolioSection[] | null>(null);
  const serverSections = settings.data?.sections;
  const serverStamp = settings.data?.updatedAt;
  const lastStamp = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (serverStamp !== lastStamp.current) {
      lastStamp.current = serverStamp;
      setSections(serverSections ?? null);
    }
  }, [serverSections, serverStamp]);

  if (settings.isLoading || !settings.data || me.isLoading || !me.data) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const data = settings.data;
  const list = sections ?? data.sections;
  const portfolioUrl = me.data.portfolioUrl;

  const persist = (
    next: Partial<Parameters<typeof save.mutate>[0]>,
    nextSections?: PortfolioSection[],
  ) => {
    if (nextSections) setSections(nextSections);
    save.mutate(
      { ...(nextSections ? { sections: nextSections } : {}), ...next },
      { onSuccess: () => setSavedAt(Date.now()) },
    );
  };

  const copyLink = async () => {
    if (!portfolioUrl) return;
    try {
      await navigator.clipboard.writeText(portfolioUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the Preview button still exists.
    }
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
            {editorCopy.title}
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{editorCopy.subtitle}</p>
        </div>
        <SaveStatus savedAt={savedAt} isPending={save.isPending} isError={save.isError} />
        <ScorePill percent={score.data?.percent ?? null} />
        {portfolioUrl ? (
          <>
            <Button variant="secondary" size="sm" onClick={() => void copyLink()}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? editorCopy.linkCopied : editorCopy.copyLink}
            </Button>
            <Button size="sm" asChild>
              <a href={portfolioUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" /> {editorCopy.preview}
              </a>
            </Button>
          </>
        ) : null}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card>
          <CardContent className="p-4">
            <SectionList
              sections={list}
              selected={selected}
              onSelect={setSelected}
              onChange={(next) => persist({}, next)}
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>{editorCopy.displayTitle}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-[13px] font-medium text-foreground">
                  {editorCopy.accentLabel}
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label={editorCopy.accentLabel}
                >
                  {PORTFOLIO_ACCENTS.map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      role="radio"
                      aria-checked={data.themeAccent === accent}
                      aria-label={editorCopy.accents[accent] ?? accent}
                      onClick={() => persist({ themeAccent: accent })}
                      className={cn(
                        "flex min-h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium",
                        data.themeAccent === accent
                          ? "border-primary bg-primary-soft text-primary-soft-foreground"
                          : "border-border text-text-secondary hover:bg-muted",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("size-3 rounded-full", {
                          "bg-primary": accent === "primary",
                          "bg-accent": accent === "accent",
                          "bg-success": accent === "success",
                          "bg-info": accent === "info",
                        })}
                      />
                      {editorCopy.accents[accent] ?? accent}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3 text-[14px] text-foreground">
                {editorCopy.showClientNames}
                <Switch
                  checked={data.showClientNames}
                  onChange={() => persist({ showClientNames: !data.showClientNames })}
                  label={editorCopy.showClientNames}
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-[14px] text-foreground">
                {editorCopy.showFollowerCounts}
                <Switch
                  checked={data.showFollowerCounts}
                  onChange={() => persist({ showFollowerCounts: !data.showFollowerCounts })}
                  label={editorCopy.showFollowerCounts}
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <CardTitle>{editorCopy.missingTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              {score.data && score.data.missing.length === 0 ? (
                <p className="text-[14px] text-success">{editorCopy.missingDone}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {(score.data?.missing ?? []).map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-[13.5px] text-foreground"
                    >
                      {editorCopy.missingLabels[item.key] ??
                        SECTION_LABELS[item.key as PortfolioSectionKey]}
                      <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[12px] font-bold text-success-soft-foreground">
                        {editorCopy.missingWeight(item.weight)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {selected === "about" ? (
            <HeroAboutPanel me={me.data} onSaved={() => setSavedAt(Date.now())} />
          ) : selected === "social" ? (
            <Card>
              <CardHeader>
                <CardTitle>{socialEditor.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-[13px] text-muted-foreground">{socialEditor.hint}</p>
                <StepPlatforms me={me.data} onDone={() => setSavedAt(Date.now())} />
              </CardContent>
            </Card>
          ) : selected === "work" ? (
            <WorkPanel onSaved={() => setSavedAt(Date.now())} />
          ) : selected === "rates" ? (
            <Card>
              <CardHeader>
                <CardTitle>{ratesEditor.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-[13px] text-muted-foreground">{ratesEditor.hint}</p>
                <StepRates me={me.data} onDone={() => setSavedAt(Date.now())} />
              </CardContent>
            </Card>
          ) : selected === "reviews" || selected === "connections" ? (
            <Card>
              <CardHeader>
                <CardTitle>{readOnlyPanels[selected].title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[13.5px] text-muted-foreground">
                  {readOnlyPanels[selected].body}
                </p>
              </CardContent>
            </Card>
          ) : selected === "experience" ? (
            <ExperiencePanel onSaved={() => setSavedAt(Date.now())} />
          ) : selected === "training" ? (
            <TrainingPanel onSaved={() => setSavedAt(Date.now())} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SaveStatus({
  savedAt,
  isPending,
  isError,
}: {
  savedAt: number | null;
  isPending: boolean;
  isError: boolean;
}) {
  // Clock as state: render stays pure, the interval moves it forward.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // First tick after 5 s; until then the label just says "saved just now".
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  if (isPending) return <p className="text-[12px] text-muted-foreground">{editorCopy.saving}</p>;
  if (isError)
    return <p className="text-[12px] font-medium text-destructive">{editorCopy.saveFailed}</p>;
  if (savedAt === null) return null;
  const seconds = now === null ? 0 : Math.max(0, Math.round((now - savedAt) / 1000));
  return (
    <p className="text-[12px] text-muted-foreground" role="status">
      {seconds < 3 ? editorCopy.savedJustNow : editorCopy.savedAgo(seconds)}
    </p>
  );
}

function ScorePill({ percent }: { percent: number | null }) {
  if (percent === null) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary-soft-foreground"
      aria-label={editorCopy.scoreLabel}
    >
      {editorCopy.score(percent)}
    </span>
  );
}
