/**
 * TanStack Query key registry. One place so cache invalidation after a
 * mutation (e.g. "mark read" invalidating the unread count) never has to
 * guess another feature's key shape. Keys are arrays so a prefix like
 * `queryKeys.jobs.all` invalidates every job-related query at once.
 */
export const queryKeys = {
  me: ["auth", "me"] as const,
  dashboard: ["creator", "dashboard"] as const,
  notifications: {
    all: ["notifications"] as const,
    list: (unreadOnly: boolean) => ["notifications", "list", { unreadOnly }] as const,
    unreadCount: ["notifications", "unread-count"] as const,
    preferences: ["notifications", "preferences"] as const,
  },
  jobs: {
    all: ["jobs"] as const,
    open: (filters: Record<string, unknown>) => ["jobs", "open", filters] as const,
    detail: (id: string) => ["jobs", "detail", id] as const,
    myApplications: (status?: string) => ["jobs", "my-applications", status] as const,
    myInvites: ["jobs", "my-invites"] as const,
    myContracts: (status?: string) => ["jobs", "my-contracts", status] as const,
    contract: (id: string) => ["jobs", "contract", id] as const,
  },
  business: {
    me: ["business", "me"] as const,
    dashboard: ["business", "dashboard"] as const,
    profile: ["business", "profile"] as const,
    billing: ["business", "billing"] as const,
    verification: ["business", "verification"] as const,
    slugAvailable: (slug: string) => ["business", "slug-available", slug] as const,
    jobs: (status?: string) => ["business", "jobs", status] as const,
    jobsTab: (tab: string) => ["business", "jobs", "tab", tab] as const,
    jobCounts: ["business", "jobs", "counts"] as const,
    job: (id: string) => ["business", "jobs", "detail", id] as const,
    applicants: (jobId: string) => ["business", "jobs", jobId, "applicants"] as const,
    contracts: (jobId: string) => ["business", "jobs", jobId, "contracts"] as const,
    payment: (contractId: string) => ["business", "contract", contractId, "payment"] as const,
    paymentsAll: ["business", "payments"] as const,
    payments: (status?: string) => ["business", "payments", status] as const,
    invoices: ["business", "invoices"] as const,
    spend: (query: Record<string, unknown>) => ["business", "spend", query] as const,
    creatorSearch: (query: Record<string, unknown>) =>
      ["business", "creator-search", query] as const,
    /** Prefix for every shortlist query (lists, per-creator membership, details). */
    shortlistsAll: ["business", "shortlists"] as const,
    shortlists: (creatorId?: string) => ["business", "shortlists", "list", creatorId] as const,
    shortlist: (id: string) => ["business", "shortlists", "detail", id] as const,
  },
  contracts: {
    /** Prefix for every contract list / summary query (business side). */
    all: ["contracts"] as const,
    list: (tab: string, creatorId?: string) => ["contracts", "list", tab, creatorId] as const,
    summary: (creatorId?: string) => ["contracts", "summary", creatorId] as const,
    reviews: (id: string) => ["contracts", "reviews", id] as const,
  },
  offers: {
    /** Prefix for every offer query on either side. */
    all: ["offers"] as const,
    list: (side: "business" | "creator", tab: string) => ["offers", side, "list", tab] as const,
    counts: (side: "business" | "creator") => ["offers", side, "counts"] as const,
  },
  connections: {
    all: ["connections"] as const,
    list: (tab: string, kind?: string) => ["connections", "list", tab, kind] as const,
    counts: ["connections", "counts"] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    list: (side: string, direction: string) => ["reviews", side, "list", direction] as const,
    summary: (side: string) => ["reviews", side, "summary"] as const,
  },
  chat: {
    /** Prefix for every conversation list (all / unread). */
    conversations: ["chat", "conversations"] as const,
    conversationList: (filter: string) => ["chat", "conversations", filter] as const,
    permission: (creatorId: string) => ["chat", "permission", creatorId] as const,
    messages: (conversationId: string) => ["chat", "messages", conversationId] as const,
  },
  earnings: {
    summary: ["earnings", "summary"] as const,
    ledger: ["earnings", "ledger"] as const,
    payouts: ["earnings", "payouts"] as const,
    slip: (payoutId: string) => ["earnings", "slip", payoutId] as const,
  },
  profile: {
    me: ["creator", "me"] as const,
  },
  portfolio: {
    settings: ["portfolio", "settings"] as const,
    score: ["portfolio", "score"] as const,
    experience: ["portfolio", "experience"] as const,
    training: ["portfolio", "training"] as const,
    workItems: ["portfolio", "work-items"] as const,
    importable: ["portfolio", "importable"] as const,
  },
  admin: {
    pendingPayments: ["admin", "payments", "pending"] as const,
    payoutsDue: ["admin", "payouts-due"] as const,
  },
  publicProfile: (username: string) => ["public", "creator", username] as const,
  /** Signed-in viewer state for a server-rendered public page (prefix: ["public", "viewer"]). */
  publicViewer: (kind: "creator" | "business", handle: string) =>
    ["public", "viewer", kind, handle] as const,
};
