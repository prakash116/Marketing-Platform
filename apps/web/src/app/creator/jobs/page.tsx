"use client";

import { JOB_SORT } from "@aurevia/shared";
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { JobCard } from "@/components/jobs/job-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOpenJobs } from "@/lib/api/jobs";
import { useLookups } from "@/lib/api/lookups";

import { jobsPageCopy } from "./copy";

import type { JobListQuery } from "@aurevia/shared";

const ANY = "any";

export default function CreatorJobsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: lookups } = useLookups();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const cityId = searchParams.get("cityId") ?? ANY;
  const categoryId = searchParams.get("categoryId") ?? ANY;
  const sort = (searchParams.get("sort") ?? JOB_SORT.NEWEST) as JobListQuery["sort"];

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === ANY || !value) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next.toString()}` as never);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setParam("q", search.trim());
    }, 400);
    return () => {
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const { data, isLoading } = useOpenJobs({
    q: searchParams.get("q") ?? undefined,
    cityId: cityId === ANY ? undefined : cityId,
    categoryId: categoryId === ANY ? undefined : categoryId,
    sort,
    limit: 50,
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <h1 className="font-display text-[22px] leading-7 font-bold text-foreground">
        {jobsPageCopy.title}
      </h1>

      <Tabs value="browse">
        <TabsList>
          <TabsTrigger value="browse" asChild>
            <Link href="/creator/jobs">{jobsPageCopy.tabBrowse}</Link>
          </TabsTrigger>
          <TabsTrigger value="applications" asChild>
            <Link href="/creator/jobs/applications">{jobsPageCopy.tabApplications}</Link>
          </TabsTrigger>
          <TabsTrigger value="invites" asChild>
            <Link href="/creator/jobs/invites">{jobsPageCopy.tabInvites}</Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            placeholder={jobsPageCopy.searchPlaceholder}
            className="pl-10"
          />
        </div>
        <Select
          value={cityId}
          onValueChange={(value) => {
            setParam("cityId", value);
          }}
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder={jobsPageCopy.anyCity} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{jobsPageCopy.anyCity}</SelectItem>
            {lookups?.cities.map((city) => (
              <SelectItem key={city.id} value={city.id}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={categoryId}
          onValueChange={(value) => {
            setParam("categoryId", value);
          }}
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder={jobsPageCopy.anyCategory} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{jobsPageCopy.anyCategory}</SelectItem>
            {lookups?.categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sort}
          onValueChange={(value) => {
            setParam("sort", value);
          }}
        >
          <SelectTrigger className="sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={JOB_SORT.NEWEST}>{jobsPageCopy.sortNewest}</SelectItem>
            <SelectItem value={JOB_SORT.BUDGET}>{jobsPageCopy.sortBudget}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : data && data.data.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.data.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{jobsPageCopy.empty}</p>
      )}
    </div>
  );
}
