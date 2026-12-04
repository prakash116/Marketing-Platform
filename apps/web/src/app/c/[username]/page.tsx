import { apiPath, formatFollowers, formatINR } from "@aurevia/shared";
import { BadgeCheck } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";

import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";

import { publicProfileCopy } from "./copy";

import type { ApiSuccess, PublicCreatorProfile } from "@aurevia/shared";
import type { Metadata } from "next";

/**
 * Runs on the server, so it uses the internal API origin: inside a container the
 * browser-facing `NEXT_PUBLIC_API_URL` (localhost) is the web container itself.
 * `cache` shares one request between the metadata and the page.
 */
const getProfile = cache(async (username: string): Promise<PublicCreatorProfile | null> => {
  const response = await fetch(
    `${serverEnv.API_INTERNAL_URL}${apiPath(`/public/creators/${encodeURIComponent(username)}`)}`,
    { cache: "no-store", signal: AbortSignal.timeout(10_000) },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Public profile request failed (${response.status})`);
  return ((await response.json()) as ApiSuccess<PublicCreatorProfile>).data;
});

export async function generateMetadata({ params }: PageProps<"/c/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: "Creator not found" };
  return {
    title: `${profile.displayName} (@${profile.username})`,
    description: profile.bio || publicProfileCopy.metaDescriptionFallback(profile.displayName),
    openGraph: {
      title: profile.displayName,
      description: profile.bio ?? undefined,
      images: profile.avatarUrl ? [profile.avatarUrl] : undefined,
    },
  };
}

export default async function PublicProfilePage({ params }: PageProps<"/c/[username]">) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) notFound();

  return (
    <div className="min-h-dvh bg-background">
      {profile.coverUrl ? (
        <div className="relative h-40 w-full sm:h-56">
          <Image
            src={profile.coverUrl}
            alt=""
            fill
            unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
            className="object-cover"
            priority
          />
        </div>
      ) : (
        <div className="h-24 w-full bg-primary-soft sm:h-32" />
      )}

      <div className="mx-auto max-w-2xl px-5 pb-16">
        <div className="-mt-10 flex items-end gap-4 sm:-mt-12">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-primary-soft text-[24px] font-bold text-primary-soft-foreground sm:size-24">
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={profile.displayName}
                width={96}
                height={96}
                unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
                className="size-full object-cover"
              />
            ) : (
              profile.displayName[0]
            )}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          <h1 className="font-display text-[22px] font-bold text-foreground">
            {profile.displayName}
          </h1>
          {profile.isVerified ? (
            <span title={publicProfileCopy.verified}>
              <BadgeCheck className="size-5 text-primary" aria-hidden="true" />
            </span>
          ) : null}
        </div>
        <p className="text-[13px] text-muted-foreground">
          @{profile.username}
          {profile.city ? ` · ${profile.city.name}, ${profile.city.state}` : null}
        </p>
        {profile.bio ? <p className="mt-3 text-[14px] text-foreground">{profile.bio}</p> : null}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {[...profile.types, ...profile.categories].map((item) => (
            <span
              key={item.slug}
              className="rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-semibold text-text-secondary"
            >
              {item.name}
            </span>
          ))}
        </div>

        {profile.platforms.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profile.platforms.map((platform) => (
              <a
                key={platform.platform}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-border bg-card p-3 text-center transition-colors duration-150 hover:bg-muted"
              >
                <p className="text-[13px] font-semibold text-foreground">{platform.platform}</p>
                <p className="text-[12px] text-muted-foreground">
                  {formatFollowers(platform.followers)} {publicProfileCopy.followers}
                </p>
              </a>
            ))}
          </div>
        ) : null}

        {profile.rates.length > 0 ? (
          <div className="mt-8">
            <h2 className="mb-2 text-[15px] font-semibold text-foreground">
              {publicProfileCopy.rateCard}
            </h2>
            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {profile.rates.map((rate, index) => (
                <div key={index} className="flex items-center justify-between p-3">
                  <span className="text-[14px] text-foreground">{rate.label}</span>
                  <span className="text-[14px] font-semibold text-foreground">
                    {formatINR(rate.pricePaise)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {profile.samples.length > 0 ? (
          <div className="mt-8">
            <h2 className="mb-2 text-[15px] font-semibold text-foreground">
              {publicProfileCopy.samples}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {profile.samples.map((sample, index) =>
                sample.imageUrl ? (
                  <div key={index} className="relative aspect-square overflow-hidden rounded-lg">
                    <Image
                      src={sample.thumbUrl ?? sample.imageUrl}
                      alt={sample.title ?? ""}
                      fill
                      unoptimized={env.NEXT_PUBLIC_APP_ENV === "development"}
                      className="object-cover"
                    />
                  </div>
                ) : sample.url ? (
                  <a
                    key={index}
                    href={sample.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex aspect-square items-center justify-center rounded-lg border border-border bg-muted p-2 text-center text-[12px] text-muted-foreground"
                  >
                    {sample.title ?? sample.platform}
                  </a>
                ) : null,
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
