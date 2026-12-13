"use client";

import { BadgeCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button, type ButtonProps } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { useRequestConnection } from "@/lib/api/creator-search";

import { connectButtonCopy as copy } from "./copy";

import type { PublicViewerState } from "@aurevia/shared";

/**
 * Connect with a creator or a business from their public page: shows Connected / Request sent
 * from the viewer state, nothing when blocked, otherwise sends the request in place.
 */
export function ConnectButton({
  target,
  status,
  name,
  className,
  size,
}: {
  target: { creatorId: string } | { businessId: string };
  status: PublicViewerState["connectionStatus"];
  name: string;
  className?: string;
  size?: ButtonProps["size"];
}) {
  const connect = useRequestConnection();
  const [sent, setSent] = useState(false);
  if (status === "blocked") return null;
  if (status === "accepted") {
    return (
      <Button variant="secondary" size={size} className={className} disabled>
        <BadgeCheck aria-hidden="true" /> {copy.connected}
      </Button>
    );
  }
  if (status === "pending" || sent) {
    return (
      <Button variant="secondary" size={size} className={className} disabled>
        {copy.requestSent}
      </Button>
    );
  }
  return (
    <Button
      variant="secondary"
      size={size}
      className={className}
      loading={connect.isPending}
      onClick={() =>
        connect.mutate(target, {
          onSuccess: () => {
            setSent(true);
            toast.success(copy.sent(name));
          },
          // 409 already connected / pending: the API message says which.
          onError: (error) => toast.error(error instanceof ApiError ? error.message : copy.failed),
        })
      }
    >
      <UserPlus aria-hidden="true" /> {copy.connect}
    </Button>
  );
}
