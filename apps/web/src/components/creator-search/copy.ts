import type { FollowerBucketId } from "@/lib/creator-search-params";

import type { Availability, CreatorSearchSort } from "@aurevia/shared";

export const creatorSearchCopy = {
  title: "Find creators",
  subtitle: "Search by name or niche, then filter by city, audience size and price.",
  searchLabel: "Search creators",
  searchPlaceholder: "Search by name, niche or keyword",
  filters: "Filters",
  filtersWithCount: (n: number) => (n ? `Filters (${n})` : "Filters"),
  clearAll: "Clear all",
  clearSearch: "Clear search",
  closeFilters: "Close filters",
  showResults: (n: number | undefined) =>
    n === undefined ? "Show creators" : `Show ${n.toLocaleString("en-IN")} creators`,
  sortLabel: "Sort by",
  sorts: {
    relevant: "Most relevant",
    followers: "Most followers",
    price_low: "Price: low to high",
    price_high: "Price: high to low",
    rating: "Top rated",
  } satisfies Record<CreatorSearchSort, string>,
  resultCount: (n: number) => (n === 1 ? "1 creator" : `${n.toLocaleString("en-IN")} creators`),
  resultCountFor: (n: number, q: string) =>
    `${n === 1 ? "1 creator" : `${n.toLocaleString("en-IN")} creators`} for “${q}”`,
  loading: "Finding creators…",
  loadMore: "Load more",
  loadingMore: "Loading more…",
  endOfResults: "That's everyone matching these filters.",
  emptyTitle: "No creators match these filters",
  emptyBody: "Try a wider follower range, another city, or fewer filters.",
  emptyNoFilters: "No creators to show yet. Check back soon.",
  error: "Could not load creators. Check your connection and try again.",
  retry: "Try again",
  removeFilter: (label: string) => `Remove filter: ${label}`,

  // filter panel
  basics: "Location & niche",
  city: "City",
  anyCity: "Any city",
  category: "Niche",
  anyCategory: "Any niche",
  creatorType: "Creator type",
  anyCreatorType: "Any type",
  platform: "Platform",
  anyPlatform: "Any platform",
  followers: "Followers",
  followerBuckets: {
    nano: "1K–10K",
    micro: "10K–100K",
    mid: "100K–500K",
    macro: "500K–1M",
    mega: "1M+",
  } satisfies Record<FollowerBucketId, string>,
  followerBucketNames: {
    nano: "Nano",
    micro: "Micro",
    mid: "Mid-tier",
    macro: "Macro",
    mega: "Mega",
  } satisfies Record<FollowerBucketId, string>,
  price: "Starting price (₹)",
  priceMin: "Min",
  priceMax: "Max",
  priceMinLabel: "Minimum starting price in rupees",
  priceMaxLabel: "Maximum starting price in rupees",
  languages: "Languages",
  availability: "Availability",
  anyAvailability: "Any",
  availabilityOptions: {
    OPEN: "Available",
    BUSY: "Busy",
    NOT_AVAILABLE: "Not available",
  } satisfies Record<Availability, string>,
  verifiedOnly: "Verified creators only",

  // chips
  chipFollowers: (label: string) => `${label} followers`,
  chipPriceRange: (min?: number, max?: number) =>
    min !== undefined && max !== undefined
      ? `₹${min.toLocaleString("en-IN")}–₹${max.toLocaleString("en-IN")}`
      : min !== undefined
        ? `From ₹${min.toLocaleString("en-IN")}`
        : `Up to ₹${(max ?? 0).toLocaleString("en-IN")}`,
  chipFollowerRange: (min?: number, max?: number) =>
    `${min?.toLocaleString("en-IN") ?? "0"}–${max?.toLocaleString("en-IN") ?? "∞"} followers`,
  chipVerified: "Verified",
};

export const creatorActionsCopy = {
  save: "Save",
  sendOffer: "Send offer",
  saved: "Saved",
  saveTo: (name: string) => `Save ${name} to a shortlist`,
  shortlistsTitle: "Save to shortlist",
  noShortlists: "No shortlists yet. Create your first one below.",
  loadingShortlists: "Loading shortlists…",
  newListPlaceholder: "New shortlist name",
  newListLabel: "New shortlist name",
  create: "Create",
  addedTo: (list: string) => `Added to ${list}`,
  removedFrom: (list: string) => `Removed from ${list}`,
  createdAndAdded: (list: string) => `Created ${list} and added the creator`,
  manageShortlists: "Manage shortlists",
  more: (name: string) => `More actions for ${name}`,
  viewPortfolio: "View portfolio",
  invite: "Invite",
  inviteNamed: (name: string) => `Invite ${name} to a job`,
  message: "Message",
  connect: "Connect",
  connectSent: (name: string) => `Connection request sent to ${name}`,
  connected: (name: string) => `You are now connected with ${name}`,
  messageNeedsRelation: "Send an invite or offer first, or connect, to message this creator.",
  failed: "Something went wrong. Please try again.",
};
