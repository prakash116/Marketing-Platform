"use client";

import { ACCOUNT_LIMITS, formatIndianMobile, type MeResponse } from "@aurevia/shared";
import { Lock, Mail, Phone } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { useUpdateName } from "@/lib/api/account";

import { businessSettingsCopy } from "./copy";
import { EmailDialog } from "./email-dialog";

const copy = businessSettingsCopy.account;

/** E.164 "+919900000001" → "+91 99000 00001". */
function displayPhone(phone: string): string {
  return phone.startsWith("+91") ? `+91 ${formatIndianMobile(phone.slice(3))}` : phone;
}

/** Name (editable), mobile number (the login, read-only) and a verified email. */
export function AccountSection({ user }: { user: MeResponse }) {
  const id = useId();
  const update = useUpdateName();
  const [name, setName] = useState(user.name ?? "");
  const [emailOpen, setEmailOpen] = useState(false);
  const trimmed = name.trim();
  const dirty = trimmed !== (user.name ?? "") && trimmed.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!dirty) return;
            update.mutate(trimmed, {
              onSuccess: () => toast.success(copy.nameSaved),
              onError: () => toast.error(copy.nameFailed),
            });
          }}
        >
          <FieldLabel htmlFor={`${id}-name`}>{copy.nameLabel}</FieldLabel>
          <div className="flex gap-2">
            <Input
              id={`${id}-name`}
              value={name}
              maxLength={ACCOUNT_LIMITS.nameMax}
              autoComplete="name"
              onChange={(event) => setName(event.target.value)}
              aria-describedby={`${id}-name-hint`}
            />
            <Button type="submit" variant="secondary" disabled={!dirty} loading={update.isPending}>
              {copy.save}
            </Button>
          </div>
          <p id={`${id}-name-hint`} className="text-[12px] text-muted-foreground">
            {copy.nameHint}
          </p>
        </form>

        <div className="flex items-start gap-3 border-t border-border pt-4">
          <Phone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-text-secondary">{copy.phoneLabel}</p>
            <p className="flex items-center gap-1.5 text-[15px] text-foreground tabular-nums">
              {displayPhone(user.phone)}
              <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{copy.phoneHint}</p>
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-border pt-4">
          <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-text-secondary">{copy.emailLabel}</p>
            <p
              className={
                user.email
                  ? "truncate text-[15px] text-foreground"
                  : "text-[15px] text-muted-foreground"
              }
            >
              {user.email ?? copy.emailNone}
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{copy.emailHint}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setEmailOpen(true)}>
            {user.email ? copy.changeEmail : copy.addEmail}
          </Button>
        </div>
      </CardContent>
      <EmailDialog open={emailOpen} onOpenChange={setEmailOpen} current={user.email} />
    </Card>
  );
}
