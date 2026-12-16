import { landingCopy } from "@/app/(marketing)/copy";
import { getFeaturedCreators } from "@/lib/api/landing";

import { CreatorMediaCard, CreatorMediaCardSkeleton } from "./creator-media-card";
import { HeroItem, HeroStagger, staggerDelay } from "./hero-motion";

const copy = landingCopy.hero.featured;
const COUNT = 4;

/** Server component: four featured creators, or nothing at all when the API has none. */
export async function FeaturedCreators() {
  const creators = await getFeaturedCreators(COUNT);
  if (!creators?.length) return null;
  return (
    <HeroStagger
      as="ul"
      aria-label={copy.label}
      className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      {creators.slice(0, COUNT).map((creator, index) => (
        <HeroItem
          key={creator.id}
          as="li"
          delay={staggerDelay(index, 0.08)}
          className={index >= 2 ? "hidden sm:block" : undefined}
        >
          <CreatorMediaCard creator={creator} priority={index === 0} />
        </HeroItem>
      ))}
    </HeroStagger>
  );
}

export function FeaturedCreatorsSkeleton() {
  return (
    <ul
      aria-label={copy.loading}
      aria-busy="true"
      className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      {Array.from({ length: COUNT }, (_, i) => (
        <li key={i} className={i >= 2 ? "hidden sm:block" : undefined}>
          <CreatorMediaCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
