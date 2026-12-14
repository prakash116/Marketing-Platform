"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { BellOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { notificationsCopy as copy } from "@/components/notifications/copy";
import { notificationIcon } from "@/components/notifications/notification-icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/lib/api/notifications";
import { cn } from "@/lib/utils";

import type { NotificationView } from "@aurevia/shared";

const FILTERS = ["all", "unread"] as const;

/** Notification inbox shared by the creator and business shells. */
export function NotificationsScreen() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const unreadOnly = filter === "unread";
  const { data, isLoading, isError, refetch } = useNotifications(unreadOnly);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const router = useRouter();

  const notifications = data?.data ?? [];
  const hasUnread = notifications.some((n) => !n.readAt);

  const openNotification = (notification: NotificationView) => {
    if (!notification.readAt) markRead.mutate(notification.id);
    if (notification.link) router.push(notification.link);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.title}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          loading={markAllRead.isPending}
          disabled={!hasUnread}
          onClick={() =>
            markAllRead.mutate(undefined, { onSuccess: () => toast.success(copy.markedAllRead) })
          }
        >
          {copy.markAllRead}
        </Button>
      </header>

      <div role="group" aria-label={copy.filtersLabel} className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
            className={cn(
              "h-9 rounded-full border px-3.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              f === filter
                ? "border-primary bg-primary-soft text-primary-soft-foreground"
                : "border-border bg-card text-text-secondary hover:text-foreground",
            )}
          >
            {copy.filters[f]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-18 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-[14px] text-text-secondary">{copy.error}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {copy.retry}
          </Button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <BellOff className="size-6" aria-hidden="true" />
          </span>
          <p className="text-[15px] font-semibold text-foreground">
            {unreadOnly ? copy.emptyUnread : copy.empty}
          </p>
          <p className="max-w-sm text-[13px] text-muted-foreground">{copy.emptyHint}</p>
        </div>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
          {notifications.map((notification) => {
            const Icon = notificationIcon[notification.type];
            const unread = !notification.readAt;
            return (
              <li key={notification.id} className="border-b border-border last:border-0">
                <button
                  type="button"
                  onClick={() => openNotification(notification)}
                  className={cn(
                    "flex w-full items-start gap-3 p-4 text-left transition-colors duration-150 outline-none hover:bg-muted focus-visible:bg-muted",
                    unread && "bg-primary-soft/30",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full",
                      unread ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-[14px]",
                        unread ? "font-semibold text-foreground" : "text-text-secondary",
                      )}
                    >
                      {notification.title}
                      {unread ? <span className="sr-only"> ({copy.newBadge})</span> : null}
                    </p>
                    <p className="line-clamp-2 text-[13px] text-muted-foreground">
                      {notification.body}
                    </p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {formatDistanceToNowStrict(new Date(notification.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  {unread ? (
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
