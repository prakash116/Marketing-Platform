"use client";

import { deliverableLabel, formatFollowers, formatINR } from "@aurevia/shared";
import { ArrowRight, BadgeCheck, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { StepBasics } from "@/components/onboarding/step-basics";
import { StepNiche } from "@/components/onboarding/step-niche";
import { StepPlatforms } from "@/components/onboarding/step-platforms";
import { StepRates } from "@/components/onboarding/step-rates";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorMe } from "@/lib/api/creator";

import { profileCopy } from "./copy";

import type { ReactNode } from "react";

export default function ProfilePage() {
  const { data: me, isLoading } = useCreatorMe();
  const [openDialog, setOpenDialog] = useState<"basics" | "platforms" | "niche" | "rates" | null>(
    null,
  );

  if (isLoading || !me) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const close = () => setOpenDialog(null);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              <AvatarImage src={me.avatar?.url ?? undefined} alt="" />
              <AvatarFallback>{me.displayName?.[0] ?? "?"}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-[17px] font-bold text-foreground">{me.displayName}</p>
                {me.verificationStatus === "VERIFIED" ? (
                  <BadgeCheck className="size-4.5 text-primary" aria-hidden="true" />
                ) : null}
              </div>
              <p className="text-[13px] text-muted-foreground">@{me.username}</p>
            </div>
          </div>
          {me.username ? (
            <Button variant="secondary" asChild>
              <Link href={`/c/${me.username}`} target="_blank" rel="noopener noreferrer">
                {profileCopy.viewPublic}
                <ExternalLink aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </CardContent>
        {me.status !== "ACTIVE" ? (
          <CardContent className="flex items-center justify-between gap-3 border-t border-border p-4">
            <div className="flex-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${me.completionPercent}%` }}
                />
              </div>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {profileCopy.completionLabel(me.completionPercent)}
              </p>
            </div>
            <Button size="sm" asChild>
              <Link href="/creator/onboarding">
                {profileCopy.finishSetup}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        ) : null}
      </Card>

      <EditableCard
        title={profileCopy.bio}
        onEdit={() => setOpenDialog("basics")}
        open={openDialog === "basics"}
        onOpenChange={(open) => setOpenDialog(open ? "basics" : null)}
        dialogTitle={profileCopy.edit + " " + profileCopy.bio}
        dialog={<StepBasics me={me} onDone={close} />}
      >
        <p className="text-[14px] text-foreground">{me.bio || profileCopy.noBio}</p>
      </EditableCard>

      <EditableCard
        title={profileCopy.platforms}
        onEdit={() => setOpenDialog("platforms")}
        open={openDialog === "platforms"}
        onOpenChange={(open) => setOpenDialog(open ? "platforms" : null)}
        dialogTitle={profileCopy.platforms}
        dialog={<StepPlatforms me={me} onDone={close} />}
      >
        {me.platforms.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{profileCopy.noPlatforms}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {me.platforms.map((platform) => (
              <div key={platform.id} className="flex items-center justify-between text-[14px]">
                <span className="font-medium text-foreground">
                  {platform.platform} · @{platform.handle}
                </span>
                <span className="text-muted-foreground">{formatFollowers(platform.followers)}</span>
              </div>
            ))}
          </div>
        )}
      </EditableCard>

      <EditableCard
        title={profileCopy.niche}
        onEdit={() => setOpenDialog("niche")}
        open={openDialog === "niche"}
        onOpenChange={(open) => setOpenDialog(open ? "niche" : null)}
        dialogTitle={profileCopy.niche}
        dialog={<StepNiche me={me} onDone={close} />}
      >
        <div className="flex flex-wrap gap-1.5">
          {[...me.types, ...me.categories].map((item) => (
            <Badge key={item.id} variant="neutral">
              {item.name}
            </Badge>
          ))}
        </div>
      </EditableCard>

      <EditableCard
        title={profileCopy.rateCard}
        onEdit={() => setOpenDialog("rates")}
        open={openDialog === "rates"}
        onOpenChange={(open) => setOpenDialog(open ? "rates" : null)}
        dialogTitle={profileCopy.rateCard}
        dialog={<StepRates me={me} onDone={close} />}
      >
        {me.rates.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">{profileCopy.noRates}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {me.rates.map((rate) => (
              <div key={rate.id} className="flex items-center justify-between text-[14px]">
                <span className="text-foreground">
                  {deliverableLabel(rate.deliverable, rate.customLabel)}
                </span>
                <span className="font-semibold text-foreground">{formatINR(rate.pricePaise)}</span>
              </div>
            ))}
          </div>
        )}
      </EditableCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/creator/verification"
          className="rounded-xl border border-border bg-card p-4 transition-colors duration-150 hover:bg-muted"
        >
          <p className="text-[14px] font-semibold text-foreground">{profileCopy.verification}</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{profileCopy.verificationHint}</p>
        </Link>
        <Link
          href="/creator/settings"
          className="rounded-xl border border-border bg-card p-4 transition-colors duration-150 hover:bg-muted"
        >
          <p className="text-[14px] font-semibold text-foreground">{profileCopy.settings}</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{profileCopy.settingsHint}</p>
        </Link>
      </div>
    </div>
  );
}

function EditableCard({
  title,
  children,
  onEdit,
  open,
  onOpenChange,
  dialog,
  dialogTitle,
}: {
  title: string;
  children: ReactNode;
  onEdit: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dialog: ReactNode;
  dialogTitle: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={profileCopy.edit} onClick={onEdit}>
              <Pencil className="size-4" aria-hidden="true" />
            </Button>
          </DialogTrigger>
          <DialogContent title={dialogTitle} className="max-h-[85vh] overflow-y-auto">
            <div className="mt-4">{dialog}</div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
