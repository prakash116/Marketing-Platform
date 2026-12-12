"use client";

import { formatISTDate, type ConnectionView } from "@aurevia/shared";
import { Check, Search, UserMinus, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { messageButtonCopy } from "@/components/chat/copy";
import { MessageButton } from "@/components/chat/message-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CONNECTION_KINDS,
  CONNECTION_TABS,
  type ConnectionAction,
  type ConnectionKindFilter,
  type ConnectionTab,
  useConnectionAction,
  useConnectionCounts,
  useConnections,
} from "@/lib/api/connections";
import { cn, initials } from "@/lib/utils";

import { connectionsCopy as copy } from "./copy";

import type { Route } from "next";

type Side = "business" | "creator";

function profileHref(c: ConnectionView): Route | null {
  const { kind, handle } = c.other;
  if (!handle) return null;
  return kind === "creator" ? `/c/${handle}` : `/b/${handle}`;
}

function ConnectionRow({
  connection,
  tab,
  side,
  onAct,
  busy,
}: {
  connection: ConnectionView;
  tab: ConnectionTab;
  side: Side;
  onAct: (action: ConnectionAction, connection: ConnectionView) => void;
  busy: boolean;
}) {
  const { other } = connection;
  const href = profileHref(connection);
  const date =
    tab === "connected"
      ? copy.connectedOn(formatISTDate(connection.respondedAt ?? connection.createdAt))
      : tab === "requests"
        ? copy.requestedOn(formatISTDate(connection.createdAt))
        : copy.sentOn(formatISTDate(connection.createdAt));
  // Chat only exists between a business and a creator.
  const chatTarget =
    tab === "connected" && other.profileId
      ? side === "business" && other.kind === "creator"
        ? { creatorId: other.profileId }
        : side === "creator" && other.kind === "business"
          ? { businessId: other.profileId }
          : null
      : null;

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar className="size-11">
          <AvatarImage src={other.avatarUrl ?? undefined} alt="" />
          <AvatarFallback>{initials(other.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {href ? (
              <Link
                href={href}
                aria-label={copy.viewProfile(other.name)}
                className="truncate rounded text-[15px] font-semibold text-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
              >
                {other.name}
              </Link>
            ) : (
              <span className="truncate text-[15px] font-semibold text-foreground">
                {other.name}
              </span>
            )}
            <Badge variant={other.kind === "creator" ? "primary" : "info"}>
              {copy.kindBadge[other.kind]}
            </Badge>
          </div>
          <p className="text-[12px] text-muted-foreground">{date}</p>
          {connection.message && tab !== "connected" ? (
            <p className="mt-2 rounded-xl bg-muted px-3 py-2 text-[13px] whitespace-pre-line text-text-secondary">
              {connection.message}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {tab === "requests" ? (
          <>
            <Button
              size="sm"
              loading={busy}
              aria-label={copy.acceptFor(other.name)}
              onClick={() => onAct("accept", connection)}
            >
              <Check aria-hidden="true" />
              {copy.accept}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              aria-label={copy.declineFor(other.name)}
              onClick={() => onAct("decline", connection)}
            >
              <X aria-hidden="true" />
              {copy.decline}
            </Button>
          </>
        ) : tab === "sent" ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            aria-label={copy.withdrawFor(other.name)}
            onClick={() => onAct("remove", connection)}
          >
            {copy.withdraw}
          </Button>
        ) : (
          <>
            {chatTarget ? (
              <MessageButton
                target={chatTarget}
                size="sm"
                ariaLabel={messageButtonCopy.labelFor(other.name)}
              />
            ) : null}
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              aria-label={copy.removeFor(other.name)}
              onClick={() => onAct("remove", connection)}
            >
              <UserMinus aria-hidden="true" />
              {copy.remove}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

/**
 * Connections shared by the business and creator shells: Connected · Requests · Sent with
 * counts, filtered to creators or businesses. Tab and filter live in the URL.
 */
export function ConnectionsScreen({ side }: { side: Side }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: ConnectionTab = (CONNECTION_TABS as readonly string[]).includes(rawTab ?? "")
    ? (rawTab as ConnectionTab)
    : "connected";
  const rawKind = searchParams.get("kind");
  const kind: ConnectionKindFilter = (CONNECTION_KINDS as readonly string[]).includes(rawKind ?? "")
    ? (rawKind as ConnectionKindFilter)
    : "all";

  const list = useConnections(tab, kind);
  const counts = useConnectionCounts();
  const act = useConnectionAction();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConnectionView | null>(null);

  const items = list.data?.pages.flatMap((p) => p.data) ?? [];
  const countFor: Record<ConnectionTab, number | undefined> = {
    connected: counts.data?.accepted,
    requests: counts.data?.incoming,
    sent: counts.data?.outgoing,
  };

  const setParams = (next: { tab?: ConnectionTab; kind?: ConnectionKindFilter }) => {
    const params = new URLSearchParams(searchParams);
    const t = next.tab ?? tab;
    if (t === "connected") params.delete("tab");
    else params.set("tab", t);
    const k = next.kind ?? kind;
    if (k === "all") params.delete("kind");
    else params.set("kind", k);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  const run = (action: ConnectionAction, connection: ConnectionView) => {
    setBusyId(connection.id);
    act.mutate(
      { id: connection.id, action },
      {
        onSuccess: () =>
          toast.success(
            action === "accept"
              ? copy.accepted(connection.other.name)
              : action === "decline"
                ? copy.declined
                : tab === "sent"
                  ? copy.withdrawn
                  : copy.removed(connection.other.name),
          ),
        onError: () => toast.error(copy.failed),
        onSettled: () => {
          setBusyId(null);
          setConfirm(null);
        },
      },
    );
  };

  const onAct = (action: ConnectionAction, connection: ConnectionView) => {
    if (action === "remove") setConfirm(connection);
    else run(action, connection);
  };

  const empty = side === "business" ? copy.empty : copy.emptyCreator;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
          {copy.title}
        </h1>
        <p className="text-[14px] text-muted-foreground">
          {side === "business" ? copy.subtitleBusiness : copy.subtitleCreator}
        </p>
      </header>

      <div
        role="tablist"
        aria-label={copy.title}
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto overflow-y-hidden border-b border-border"
      >
        {CONNECTION_TABS.map((t) => {
          const active = t === tab;
          const n = countFor[t];
          return (
            <button
              key={t}
              type="button"
              role="tab"
              id={`connections-tab-${t}`}
              aria-selected={active}
              aria-controls="connections-panel"
              aria-label={copy.tabCount(copy.tabs[t], n)}
              onClick={() => setParams({ tab: t })}
              className={cn(
                "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-[14px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {copy.tabs[t]}
              {n !== undefined ? (
                <span
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[12px] tabular-nums",
                    t === "requests" && n > 0
                      ? "bg-primary text-primary-foreground"
                      : active
                        ? "bg-primary-soft text-primary-soft-foreground"
                        : "bg-muted",
                  )}
                >
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div role="group" aria-label={copy.kindLabel} className="flex flex-wrap gap-2">
        {CONNECTION_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === kind}
            onClick={() => setParams({ kind: k })}
            className={cn(
              "h-9 rounded-full border px-3.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              k === kind
                ? "border-primary bg-primary-soft text-primary-soft-foreground"
                : "border-border bg-card text-text-secondary hover:text-foreground",
            )}
          >
            {copy.kinds[k]}
          </button>
        ))}
      </div>

      <div id="connections-panel" role="tabpanel" aria-labelledby={`connections-tab-${tab}`}>
        {list.isLoading ? (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-20 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : list.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="text-[14px] text-text-secondary">{copy.error}</p>
            <Button variant="secondary" onClick={() => void list.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : items.length ? (
          <>
            <ul className="flex flex-col gap-3">
              {items.map((c) => (
                <ConnectionRow
                  key={c.id}
                  connection={c}
                  tab={tab}
                  side={side}
                  onAct={onAct}
                  busy={busyId === c.id}
                />
              ))}
            </ul>
            {list.hasNextPage ? (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="secondary"
                  loading={list.isFetchingNextPage}
                  onClick={() => void list.fetchNextPage()}
                >
                  {copy.loadMore}
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Users className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-md text-[14px] text-text-secondary">{empty[tab]}</p>
            {side === "business" && tab === "connected" ? (
              <Button asChild>
                <Link href="/business/creators">
                  <Search aria-hidden="true" />
                  {copy.findCreators}
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      </div>

      {confirm ? (
        <Dialog open onOpenChange={(open) => !open && setConfirm(null)}>
          <DialogContent
            title={
              tab === "sent"
                ? copy.confirmWithdrawTitle
                : copy.confirmRemoveTitle(confirm.other.name)
            }
          >
            <p className="mt-2 text-[14px] text-text-secondary">
              {tab === "sent" ? copy.confirmWithdrawBody : copy.confirmRemoveBody}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                {copy.cancel}
              </Button>
              <Button
                variant="destructive"
                loading={act.isPending}
                onClick={() => run("remove", confirm)}
              >
                {tab === "sent" ? copy.withdraw : copy.remove}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
