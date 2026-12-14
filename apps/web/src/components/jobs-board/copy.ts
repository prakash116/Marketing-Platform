/** User-facing strings for the public jobs board (`/jobs`) and the shared job card. */
export const jobsBoardCopy = {
  metaTitle: "Paid creator jobs near you",
  metaDescription:
    "Open briefs from local businesses on Aurevia: reels, stories, shoots and more. Filter by city, budget and format, then apply in a minute.",
  eyebrow: "Jobs board",
  title: "Paid briefs from local businesses",
  intro: "Find work that fits your city, format and rate. Apply in a minute with your portfolio.",

  searchLabel: "Search jobs",
  searchPlaceholder: "Search by title or brief…",
  search: "Search",
  clearSearch: "Clear search",
  count: (n: number) => `${n.toLocaleString("en-IN")} open job${n === 1 ? "" : "s"}`,
  sortLabel: "Sort by",
  sorts: { newest: "Newest", budget_high: "Highest budget", apply_by: "Closing soon" },
  filters: "Filters",
  filtersCount: (n: number) => `Filters (${n})`,
  showResults: "Show results",
  closeFilters: "Close filters",
  clearAll: "Clear all",
  removeFilter: (label: string) => `Remove filter: ${label}`,

  filter: {
    location: "Location",
    anyCity: "Any city",
    remoteOnly: "Remote only",
    category: "Category",
    anyCategory: "Any category",
    creatorType: "Creator type",
    anyCreatorType: "Any creator type",
    deliverable: "Deliverable",
    anyDeliverable: "Any deliverable",
    budget: "Budget (₹)",
    budgetMin: "Min",
    budgetMax: "Max",
    posted: "Posted",
    postedAny: "Any time",
    postedWithin: { "24h": "Last 24 hours", "7d": "Last 7 days", "30d": "Last 30 days" },
    budgetChip: (min?: number, max?: number) =>
      min !== undefined && max !== undefined
        ? `₹${min.toLocaleString("en-IN")} – ₹${max.toLocaleString("en-IN")}`
        : min !== undefined
          ? `From ₹${min.toLocaleString("en-IN")}`
          : `Up to ₹${(max ?? 0).toLocaleString("en-IN")}`,
  },

  empty: {
    title: "No jobs match these filters",
    body: "Try a wider budget, another city or fewer filters. New briefs are posted every day.",
    clear: "Clear filters",
  },
  error: "Couldn't load more jobs.",
  retry: "Try again",
  loadMore: "Load more jobs",
  loading: "Loading more jobs…",
  loadingFirst: "Loading jobs…",
  loadError: "Couldn't load jobs.",
  end: "You've seen every open job.",

  card: {
    remote: "Remote",
    verified: "Verified business",
    new: "New",
    posted: (ago: string) => `Posted ${ago}`,
    closesToday: "Closes today",
    closesTomorrow: "Closes tomorrow",
    closesIn: (days: number) => `Closes in ${days} days`,
    anyCreator: "Any creator",
    budgetRange: (min: string, max: string) => (min === max ? min : `${min} – ${max}`),
  },
};
