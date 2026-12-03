"use client";

import { formatINR } from "@aurevia/shared";
import { format } from "date-fns";
import Link from "next/link";

import { StatusBadge } from "@/components/jobs/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyContracts } from "@/lib/api/jobs";

import { workListCopy } from "./copy";

import type { Route } from "next";

export default function MyWorkPage() {
  const { data, isLoading } = useMyContracts();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {workListCopy.title}
      </h1>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : data && data.data.length > 0 ? (
        <div className="flex flex-col gap-2">
          {data.data.map((contract) => (
            <Link key={contract.id} href={`/creator/work/${contract.id}` as Route}>
              <Card className="transition-colors duration-150 hover:bg-muted">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-foreground">
                      {contract.job.title}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {contract.business.businessName} · {formatINR(contract.agreedPaise)} ·{" "}
                      {workListCopy.deliverBy} {format(new Date(contract.deliverBy), "d MMM")}
                    </p>
                  </div>
                  <StatusBadge status={contract.status} className="shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{workListCopy.empty}</p>
      )}
    </div>
  );
}
