"use client";

import { UserRole } from "@aurevia/shared";
import { User } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { useCreatorMe } from "@/lib/api/creator";
import { readRoleCookie } from "@/lib/auth/role-cookie";
import { roleHomePath } from "@/lib/auth/role-routes";

import { headerCopy as copy } from "./copy";
import { asRoute } from "./nav-config";

import type { ReactNode } from "react";

const subscribeNoop = () => () => {};

/**
 * Until the silent refresh settles after a reload, the role cookie is the only hint that
 * someone is signed in; using it stops "Login" flashing at a signed-in user.
 */
function useSignedInRole(): { signedIn: boolean; role: string | null } {
  const { hydrated, user } = useSession();
  const hint = useSyncExternalStore(subscribeNoop, readRoleCookie, () => null);
  if (user) return { signedIn: true, role: user.activeRole };
  return hydrated ? { signedIn: false, role: null } : { signedIn: hint !== null, role: hint };
}

export interface AuthSwitchProps {
  /** `icon`: round profile picture (header). `button`: full-width button (mobile menu). */
  variant: "icon" | "button";
  /** Login, shown to signed-out visitors. */
  children: ReactNode;
}

/** Swaps the signed-out buttons for a link to the visitor's own dashboard. */
export function AuthSwitch({ variant, children }: AuthSwitchProps) {
  const { signedIn, role } = useSignedInRole();
  const { user } = useSession();
  if (!signedIn) return children;

  const href = asRoute(roleHomePath(role));
  if (variant === "button") {
    return (
      <Button className="h-12 w-full" asChild>
        <Link href={href} prefetch={false}>
          {copy.openDashboard}
        </Link>
      </Button>
    );
  }
  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={copy.openDashboard}
      title={copy.openDashboard}
      className="rounded-full ring-2 ring-primary-border transition-shadow hover:ring-primary focus-visible:ring-ring focus-visible:outline-none"
    >
      <Avatar className="size-11">
        {user?.activeRole === UserRole.CREATOR ? <CreatorPhoto /> : null}
        <AvatarFallback>
          <User className="size-5" aria-hidden="true" />
        </AvatarFallback>
      </Avatar>
    </Link>
  );
}

function CreatorPhoto() {
  const { data } = useCreatorMe();
  const src = data?.avatar?.thumbUrl ?? data?.avatar?.url;
  return src ? <AvatarImage src={src} alt="" /> : null;
}
