"use client";

import { UserRole } from "@aurevia/shared";
import { Bell, Building2, LogOut, Settings, UserCog } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { badgeLabel } from "@/lib/nav";
import { initials } from "@/lib/utils";

import { businessShellCopy } from "./copy";

export function BusinessHeader() {
  const router = useRouter();
  const { user } = useSession();
  const hasCreatorRole = user?.roles.includes(UserRole.CREATOR) ?? false;
  const { data: unread } = useUnreadCount();
  const unreadLabel = badgeLabel(unread);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:h-16 lg:px-6">
      <Logo size={28} href="/business" className="lg:hidden" />
      <div className="flex-1" />

      <Link
        href="/business/notifications"
        aria-label={`${businessShellCopy.notifications}${unreadLabel ? `, ${unreadLabel} unread` : ""}`}
        className="relative flex size-10 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadLabel ? (
          <Badge
            variant="destructive"
            className="absolute top-1.5 right-1.5 h-4 min-w-4 justify-center rounded-full p-0 text-[10px] leading-4"
          >
            {unreadLabel}
          </Badge>
        ) : null}
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={businessShellCopy.accountMenu}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar>
            <AvatarFallback>{initials(user?.name ?? user?.phone ?? "?")}</AvatarFallback>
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
          {hasCreatorRole ? (
            <DropdownMenuItem
              onSelect={() => {
                void switchActiveRole(UserRole.CREATOR).then(() => {
                  router.push("/creator");
                });
              }}
            >
              <UserCog aria-hidden="true" />
              {businessShellCopy.switchToCreator}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <Link href="/business/profile">
              <Building2 aria-hidden="true" />
              {businessShellCopy.businessProfile}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/business/settings">
              <Settings aria-hidden="true" />
              {businessShellCopy.settings}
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
            {businessShellCopy.logOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
