"use client";

import { UserRole } from "@aurevia/shared";
import { Bell, LogOut, Settings, UserCog } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/hooks/use-session";
import { useUnreadCount } from "@/lib/api/notifications";
import { logout, switchActiveRole } from "@/lib/auth/session";

import { shellCopy } from "./copy";

function initials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "");
}

export function CreatorHeader() {
  const router = useRouter();
  const { user } = useSession();
  const { data: unread } = useUnreadCount();
  const hasBusinessRole = user?.roles.includes(UserRole.BUSINESS) ?? false;

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:h-16 lg:px-6">
      <Logo size={28} href="/creator" className="lg:hidden" />
      <div className="flex-1" />

      <Link
        href="/creator/notifications"
        aria-label={`${shellCopy.notifications}${unread ? `, ${unread} unread` : ""}`}
        className="relative flex size-10 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread ? (
          <Badge
            variant="destructive"
            className="absolute top-1.5 right-1.5 h-4 min-w-4 justify-center rounded-full p-0 text-[10px] leading-4"
          >
            {unread > 9 ? "9+" : unread}
          </Badge>
        ) : null}
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={shellCopy.accountMenu}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar>
            <AvatarImage src={undefined} alt="" />
            <AvatarFallback>{initials(user?.name ?? null)}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <div className="px-2.5 pt-2 pb-2">
            <p className="truncate text-[14px] leading-5 font-semibold text-foreground">
              {user?.name ?? user?.phone}
            </p>
            <p className="truncate text-[12px] leading-4 text-muted-foreground">{user?.phone}</p>
          </div>
          <DropdownMenuSeparator />
          {hasBusinessRole ? (
            <DropdownMenuItem
              onSelect={() => {
                void switchActiveRole(UserRole.BUSINESS).then(() => {
                  router.push("/business");
                });
              }}
            >
              <UserCog aria-hidden="true" />
              {shellCopy.switchToBusiness}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <Link href="/creator/settings">
              <Settings aria-hidden="true" />
              {shellCopy.settings}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              void logout().then(() => {
                router.push("/login");
              });
            }}
          >
            <LogOut aria-hidden="true" />
            {shellCopy.logOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
