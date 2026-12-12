"use client";

import {
  Briefcase,
  ExternalLink,
  HandCoins,
  MessageSquare,
  MoreHorizontal,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { SendOfferDialog } from "@/components/offers/send-offer-dialog";
import { HireDialog } from "@/components/portfolio/hire-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStartConversation } from "@/lib/api/chat";
import { ApiError } from "@/lib/api/client";
import { useRequestConnection } from "@/lib/api/creator-search";

import { creatorActionsCopy as copy } from "./copy";
import { SaveToShortlist } from "./save-to-shortlist";

import type { CreatorSearchCard } from "@aurevia/shared";
import type { Route } from "next";
import type { ReactNode } from "react";

/**
 * The action row under a creator card for a business: Save (shortlist popover), Invite to job
 * and a "more" menu with View portfolio, Send offer, Message and Connect.
 */
export function CreatorActions({
  creator,
  menuItems,
}: {
  creator: CreatorSearchCard;
  /** Extra items at the end of the "more" menu (e.g. remove from this shortlist). */
  menuItems?: ReactNode;
}) {
  const router = useRouter();
  const name = creator.displayName ?? creator.username ?? "";
  const [inviteOpen, setInviteOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const start = useStartConversation();
  const connect = useRequestConnection();

  const message = () => {
    start.mutate(
      { creatorId: creator.id },
      {
        onSuccess: (response) => router.push(`/business/messages?c=${response.data.id}` as Route),
        onError: (error) =>
          toast.error(
            error instanceof ApiError && error.status === 403
              ? copy.messageNeedsRelation
              : copy.failed,
          ),
      },
    );
  };

  const requestConnection = () => {
    connect.mutate(
      { creatorId: creator.id },
      {
        onSuccess: (response) =>
          toast.success(
            response.data.status === "ACCEPTED" ? copy.connected(name) : copy.connectSent(name),
          ),
        // 409 already connected / pending: the API message says which.
        onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
      },
    );
  };

  return (
    <>
      <SaveToShortlist creatorId={creator.id} creatorName={name} />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setInviteOpen(true)}
        aria-label={copy.inviteNamed(name)}
      >
        <Briefcase aria-hidden="true" />
        {copy.invite}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={copy.more(name)} className="ml-auto">
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {creator.username ? (
            <>
              <DropdownMenuItem asChild>
                <Link href={`/c/${creator.username}` as Route}>
                  <ExternalLink aria-hidden="true" />
                  {copy.viewPortfolio}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem onSelect={() => setOfferOpen(true)}>
            <HandCoins aria-hidden="true" />
            {copy.sendOffer}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={start.isPending} onSelect={message}>
            <MessageSquare aria-hidden="true" />
            {copy.message}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={connect.isPending} onSelect={requestConnection}>
            <UserPlus aria-hidden="true" />
            {copy.connect}
          </DropdownMenuItem>
          {menuItems ? (
            <>
              <DropdownMenuSeparator />
              {menuItems}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {inviteOpen ? (
        <HireDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          creatorName={name}
          inviteId={creator.id}
        />
      ) : null}
      <SendOfferDialog
        open={offerOpen}
        onOpenChange={setOfferOpen}
        creatorId={creator.id}
        creatorName={name}
      />
    </>
  );
}
