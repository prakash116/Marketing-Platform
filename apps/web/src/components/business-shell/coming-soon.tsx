import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

import { businessShellCopy } from "./copy";

import type { LucideIcon } from "lucide-react";

/** Placeholder for a business section whose screen lands in a later task. */
export function ComingSoon({
  section,
  icon: Icon,
}: {
  section: keyof typeof businessShellCopy.sections;
  icon: LucideIcon;
}) {
  const title = businessShellCopy.sections[section];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">{title}</h1>
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <Icon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-[15px] text-muted-foreground">{businessShellCopy.comingSoon}</p>
          <Link href="/business" className="text-[14px] font-semibold text-primary hover:underline">
            {businessShellCopy.backHome}
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
