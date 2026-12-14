"use client";

import { LogOut, MonitorSmartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { logoutEverywhere } from "@/lib/api/account";
import { logout } from "@/lib/auth/session";

import { businessSettingsCopy } from "./copy";

const copy = businessSettingsCopy.sessions;

/** Log out here, or revoke every session (lost phone, shared computer). */
export function SessionsSection() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState<"one" | "all" | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col">
        <div className="flex items-center gap-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium text-foreground">{copy.logOut}</p>
            <p className="text-[12px] text-muted-foreground">{copy.logOutHint}</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={busy === "one"}
            onClick={() => {
              setBusy("one");
              void logout().then(() => router.push("/login"));
            }}
          >
            <LogOut aria-hidden="true" />
            {copy.logOut}
          </Button>
        </div>
        <div className="flex items-center gap-3 border-t border-border py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium text-foreground">{copy.logOutAll}</p>
            <p className="text-[12px] text-muted-foreground">{copy.logOutAllHint}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(true)}>
            <MonitorSmartphone aria-hidden="true" />
            {copy.logOutAll}
          </Button>
        </div>
      </CardContent>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent title={copy.confirmTitle}>
          <p className="mt-2 text-[14px] text-text-secondary">{copy.confirmBody}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary">{copy.cancel}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              loading={busy === "all"}
              onClick={() => {
                setBusy("all");
                logoutEverywhere()
                  .then(() => router.push("/login"))
                  .catch(() => {
                    setBusy(null);
                    toast.error(copy.failed);
                  });
              }}
            >
              {copy.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
