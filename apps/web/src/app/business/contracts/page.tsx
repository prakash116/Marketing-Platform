"use client";

import {
  BUSINESS_CONTRACT_TABS,
  deliverableLabel,
  formatINRCompact,
  formatISTDate,
  type BusinessContractTab,
  type ContractView,
} from "@aurevia/shared";
import { FileSignature, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { contractsListCopy as copy, contractStatusLabel } from "@/components/contracts/copy";
import { StatusBadge } from "@/components/jobs/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusinessContracts, useContractSummary } from "@/lib/api/contracts";
import { cn, initials } from "@/lib/utils";

import type { Route } from "next";

const ALL = "all";

function ContractRow({ contract }: { contract: ContractView }) {
  const name = contract.creator.displayName ?? contract.creator.username ?? "";
  return (
    <li className="relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition duration-200 hover:border-primary-border hover:shadow-md sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar>
          <AvatarImage src={contract.creator.avatarUrl ?? undefined} alt="" />
          <AvatarFallback>{initials(name || "?")}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <Link
            href={`/business/contracts/${contract.id}` as Route}
            aria-label={copy.open(contract.title)}
            className="block truncate text-[15px] font-semibold text-foreground outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {contract.title}
          </Link>
          <p className="truncate text-[13px] text-muted-foreground">
            {name}
            <span aria-hidden="true"> · </span>
            {contract.job ? copy.fromJob : copy.fromOffer}
            {contract.deliverables.length ? (
              <>
                <span aria-hidden="true"> · </span>
                {contract.deliverables.map((d) => deliverableLabel(d)).join(", ")}
              </>
            ) : null}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="text-left sm:w-32 sm:text-right">
          <p className="font-display text-[16px] font-bold text-foreground tabular-nums">
            {formatINRCompact(contract.agreedPaise)}
          </p>
          <p className="text-[12px] text-muted-foreground">
            {copy.due(formatISTDate(contract.deliverBy))}
          </p>
        </div>
        <div className="flex shrink-0 justify-end sm:w-40">
          <StatusBadge status={contract.status} label={contractStatusLabel[contract.status]} />
        </div>
      </div>
    </li>
  );
}

/**
 * /business/contracts — every contract, by stage (To pay · In progress · To review · …) with
 * counts, filterable by creator. Tab and creator live in the URL.
 */
export default function BusinessContractsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: BusinessContractTab = (BUSINESS_CONTRACT_TABS as readonly string[]).includes(
    rawTab ?? "",
  )
    ? (rawTab as BusinessContractTab)
    : "all";
  const creatorId = searchParams.get("creator") ?? undefined;
  const summary = useContractSummary(creatorId);
  const contracts = useBusinessContracts(tab, creatorId);

  // Native history: a client-only URL change, no server round trip.
  const setParams = (next: { tab?: BusinessContractTab; creator?: string | null }) => {
    const params = new URLSearchParams(searchParams);
    const t = next.tab ?? tab;
    if (t === "all") params.delete("tab");
    else params.set("tab", t);
    const c = next.creator === undefined ? creatorId : next.creator;
    if (c) params.set("creator", c);
    else params.delete("creator");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  };

  const creators = summary.data?.creators ?? [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] leading-8 font-bold text-foreground">
            {copy.title}
          </h1>
          <p className="text-[14px] text-muted-foreground">{copy.subtitle}</p>
        </div>
        {creators.length > 1 || creatorId ? (
          <div className="flex items-center gap-2">
            <label htmlFor="contract-creator" className="text-[13px] text-muted-foreground">
              {copy.creatorFilter}
            </label>
            <Select
              value={creatorId ?? ALL}
              onValueChange={(v) => setParams({ creator: v === ALL ? null : v })}
            >
              <SelectTrigger id="contract-creator" className="h-10 w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{copy.allCreators}</SelectItem>
                {creators.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </header>

      <div
        role="tablist"
        aria-label={copy.title}
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto overflow-y-hidden border-b border-border"
      >
        {BUSINESS_CONTRACT_TABS.map((t) => {
          const active = t === tab;
          const n = summary.data?.counts[t];
          return (
            <button
              key={t}
              type="button"
              role="tab"
              id={`contracts-tab-${t}`}
              aria-selected={active}
              aria-controls="contracts-panel"
              aria-label={copy.tabCount(copy.tabs[t], n)}
              onClick={() => setParams({ tab: t })}
              className={cn(
                "-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-[14px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {copy.tabs[t]}
              {n !== undefined ? (
                <span
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-[12px] tabular-nums",
                    active ? "bg-primary-soft text-primary-soft-foreground" : "bg-muted",
                  )}
                >
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div id="contracts-panel" role="tabpanel" aria-labelledby={`contracts-tab-${tab}`}>
        {contracts.isLoading ? (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-24 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : contracts.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="text-[14px] text-text-secondary">{copy.error}</p>
            <Button variant="secondary" onClick={() => void contracts.refetch()}>
              {copy.retry}
            </Button>
          </div>
        ) : contracts.data?.length ? (
          <ul className="flex flex-col gap-3">
            {contracts.data.map((c) => (
              <ContractRow key={c.id} contract={c} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <FileSignature className="size-6" aria-hidden="true" />
            </span>
            <p className="max-w-md text-[14px] text-text-secondary">
              {creatorId ? copy.emptyForCreator : copy.empty[tab]}
            </p>
            {tab === "all" && !creatorId ? (
              <Button asChild>
                <Link href="/business/creators">
                  <Search aria-hidden="true" />
                  {copy.findCreators}
                </Link>
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
