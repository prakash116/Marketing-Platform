"use client";

import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotificationPreferences, useSetNotificationPreferences } from "@/lib/api/notifications";

import { businessNotificationLabels, businessSettingsCopy } from "./copy";

import type { NotificationType } from "@aurevia/shared";

const copy = businessSettingsCopy.notifications;

/** One switch per business email; in-app notifications can't be turned off. */
export function NotificationsSection({ hasEmail }: { hasEmail: boolean }) {
  const { data: preferences, isLoading } = useNotificationPreferences();
  const setPreferences = useSetNotificationPreferences();
  const emailOff = new Set(preferences?.emailOff ?? []);

  const toggle = (type: NotificationType) => {
    const next = new Set(emailOff);
    if (next.has(type)) next.delete(type);
    else next.add(type);
    setPreferences.mutate(
      { emailOff: [...next] },
      {
        onSuccess: () => toast.success(copy.saved),
        onError: () => toast.error(copy.saveFailed),
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <p className="text-[12px] text-muted-foreground">
          {hasEmail ? copy.hint : `${copy.hint} ${copy.noEmail}`}
        </p>
      </CardHeader>
      <CardContent>
        {isLoading || !preferences ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ul className="flex flex-col">
            {businessNotificationLabels.map(([type, label]) => {
              const on = !emailOff.has(type);
              return (
                <li key={type} className="border-t border-border first:border-t-0">
                  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-2.5">
                    <span className="text-[14px] text-foreground">{label}</span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={on}
                      aria-checked={on}
                      disabled={setPreferences.isPending}
                      onChange={() => toggle(type)}
                      className="size-4.5 shrink-0 cursor-pointer rounded accent-primary"
                    />
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
