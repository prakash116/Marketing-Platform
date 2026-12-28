import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

import { adminHomeCopy } from "./copy";

export default function AdminHomePage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {adminHomeCopy.title}
      </h1>
      <Link href="/admin/payments">
        <Card className="transition-colors duration-150 hover:bg-muted">
          <CardContent className="p-5 text-[15px] font-semibold text-foreground">
            {adminHomeCopy.paymentsCard}
          </CardContent>
        </Card>
      </Link>
      <Link href="/admin/payouts-due">
        <Card className="transition-colors duration-150 hover:bg-muted">
          <CardContent className="p-5 text-[15px] font-semibold text-foreground">
            {adminHomeCopy.payoutsCard}
          </CardContent>
        </Card>
      </Link>
      <Link href="/admin/disputes">
        <Card className="transition-colors duration-150 hover:bg-muted">
          <CardContent className="p-5 text-[15px] font-semibold text-foreground">
            {adminHomeCopy.disputesCard}
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
