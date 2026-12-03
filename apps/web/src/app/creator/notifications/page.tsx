"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { notificationsCopy } from "@/components/notifications/copy";
import { notificationIcon } from "@/components/notifications/notification-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/lib/api/notifications";
import { cn } from "@/lib/utils";

import type { NotificationView } from "@aurevia/shared";

export default function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, isLoading } = useNotifications(unreadOnly);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const router = useRouter();

  const notifications = data?.data ?? [];

  const openNotification = (notification: NotificationView) => {
    if (!notification.readAt) markRead.mutate(notification.id);
    if (notification.link) router.push(notification.link);
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
          {notificationsCopy.title}
        </h1>
        <Button
          size="sm"
          variant="secondary"
          disabled={markAllRead.isPending}
          onClick={() => markAllRead.mutate()}
        >
          {notificationsCopy.markAllRead}
        </Button>
      </div>

      <label className="flex items-center gap-2 text-[13px] font-medium text-text-secondary">
        <input
          type="checkbox"
          checked={unreadOnly}
          onChange={(event) => setUnreadOnly(event.target.checked)}
          className="size-4 cursor-pointer rounded accent-primary"
        />
        {notificationsCopy.unreadOnly}
      </label>

      <Card>
        <CardContent className="flex flex-col gap-1 p-2">
          {isLoading ? (
            Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)
          ) : notifications.length === 0 ? (
            <p className="p-4 text-center text-[13px] text-muted-foreground">
              {unreadOnly ? notificationsCopy.emptyUnread : notificationsCopy.empty}
            </p>
          ) : (
            notifications.map((notification) => {
              const Icon = notificationIcon[notification.type];
              const unread = !notification.readAt;
              const content = (
                <>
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
                        "truncate text-[13.5px]",
                        unread ? "font-semibold text-foreground" : "text-text-secondary",
                      )}
                    >
                      {notification.title}
                    </p>
                    <p className="truncate text-[12.5px] text-muted-foreground">
                      {notification.body}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatDistanceToNowStrict(new Date(notification.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  {unread ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 size-2 shrink-0 rounded-full bg-primary"
                    />
                  ) : null}
                </>
              );
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => openNotification(notification)}
                  className="flex items-start gap-3 rounded-lg p-3 text-left transition-colors duration-150 hover:bg-muted"
                >
                  {content}
                </button>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
