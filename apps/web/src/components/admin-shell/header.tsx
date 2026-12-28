"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/hooks/use-session";
import { logout } from "@/lib/auth/session";
import { initials } from "@/lib/utils";

import { adminShellCopy } from "./copy";

export function AdminHeader() {
  const router = useRouter();
  const { user } = useSession();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:h-16 lg:px-6">
      <Logo size={28} href="/admin" />
      <nav className="flex items-center gap-4 text-[13px] font-semibold text-text-secondary">
        <Link href="/admin/payments" className="hover:text-foreground">
          {adminShellCopy.navPayments}
        </Link>
        <Link href="/admin/payouts-due" className="hover:text-foreground">
          {adminShellCopy.navPayoutsDue}
        </Link>
        <Link href="/admin/disputes" className="hover:text-foreground">
          {adminShellCopy.navDisputes}
        </Link>
      </nav>
      <div className="flex-1" />

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={adminShellCopy.accountMenu}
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
          </div>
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
            {adminShellCopy.logOut}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
