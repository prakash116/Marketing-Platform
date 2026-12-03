"use client";

import { EMAILABLE_NOTIFICATION_TYPES } from "@aurevia/shared";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { StepPayout } from "@/components/onboarding/step-payout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreatorMe } from "@/lib/api/creator";
import { useNotificationPreferences, useSetNotificationPreferences } from "@/lib/api/notifications";
import { logout } from "@/lib/auth/session";

import { notificationTypeLabel, settingsCopy } from "./copy";

import type { NotificationType } from "@aurevia/shared";

export default function SettingsPage() {
  const router = useRouter();
  const { data: me, isLoading: loadingMe } = useCreatorMe();
  const { data: preferences, isLoading: loadingPrefs } = useNotificationPreferences();
  const setPreferences = useSetNotificationPreferences();
  const [payoutOpen, setPayoutOpen] = useState(false);

  if (loadingMe || loadingPrefs || !me || !preferences) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const emailOff = new Set(preferences.emailOff);

  const toggle = (type: NotificationType) => {
    const next = new Set(emailOff);
    if (next.has(type)) next.delete(type);
    else next.add(type);
    setPreferences.mutate(
      { emailOff: [...next] },
      {
        onSuccess: () => toast.success(settingsCopy.saved),
        onError: () => toast.error(settingsCopy.saveFailed),
      },
    );
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <h1 className="font-display text-[20px] font-bold text-foreground">{settingsCopy.title}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{settingsCopy.notifications}</CardTitle>
          <p className="text-[12px] text-muted-foreground">{settingsCopy.notificationsHint}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {EMAILABLE_NOTIFICATION_TYPES.map((type) => (
            <label
              key={type}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-t border-border py-2.5 first:border-t-0"
            >
              <span className="text-[14px] text-foreground">{notificationTypeLabel[type]}</span>
              <input
                type="checkbox"
                checked={!emailOff.has(type)}
                onChange={() => toggle(type)}
                className="size-4.5 cursor-pointer rounded accent-primary"
              />
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{settingsCopy.payout}</CardTitle>
            <p className="text-[12px] text-muted-foreground">{settingsCopy.payoutHint}</p>
          </div>
          <Dialog open={payoutOpen} onOpenChange={setPayoutOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm">
                {me.payout ? settingsCopy.edit : settingsCopy.add}
              </Button>
            </DialogTrigger>
            <DialogContent title={settingsCopy.payout}>
              <div className="mt-4">
                <StepPayout me={me} onDone={() => setPayoutOpen(false)} />
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        {me.payout ? (
          <CardContent className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            <p>{me.payout.upiId}</p>
            <p>PAN {me.payout.panMasked}</p>
          </CardContent>
        ) : null}
      </Card>

      <Button
        variant="secondary"
        onClick={() => {
          void logout().then(() => router.push("/login"));
        }}
      >
        <LogOut aria-hidden="true" />
        {settingsCopy.logOut}
      </Button>
      <p className="-mt-3 text-center text-[12px] text-muted-foreground">
        {settingsCopy.logOutHint}
      </p>
    </div>
  );
}
