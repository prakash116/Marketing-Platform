/** User-facing strings for the public creator portfolio (`/c/[username]`). */
export const publicProfileCopy = {
  verified: "Verified",
  followers: "followers",
  rateCard: "Rate card",
  samples: "Recent work",
  metaDescriptionFallback: (name: string) => `${name} on Aurevia — creator profile and rate card.`,
  metaDescription: (name: string, headline: string | null, city: string | null) =>
    [name, headline, city ? `based in ${city}` : null].filter(Boolean).join(" · "),
  notFoundTitle: "Creator not found",
  // Hero
  hireMe: "Hire me",
  connect: "Connect",
  connectPending: "Request sent",
  connected: "Connected",
  message: "Message",
  share: "Share",
  copyLink: "Copy link",
  linkCopied: "Link copied",
  shareWhatsApp: "Share on WhatsApp",
  editPortfolio: "Edit portfolio",
  openToWork: "Open to work",
  bookedTill: (date: string) => `Booked till ${date}`,
  notAvailable: "Not taking new work",
  statFollowers: "Followers",
  statProjects: "Projects",
  statClients: "Clients",
  statConnections: "Connections",
  statRating: "Rating",
  // Section navigation
  sectionNav: "On this page",
  // About
  aboutTitle: "About",
  availableFor: "Available for",
  workModes: { REMOTE: "Remote", ON_SITE: "On-site", TRAVEL: "Will travel" } as Record<
    string,
    string
  >,
  audienceTitle: "Audience snapshot",
  audienceNote: "Self-reported by the creator",
  topCities: "Top cities",
  ageRange: "Age range",
  genderSplit: "Audience",
  languages: "Languages",
  // Social
  socialTitle: "Social",
  primaryPlatform: "Primary",
  avgViews: "avg views",
  openOn: (platform: string) => `Open on ${platform}`,
  // Work
  workTitle: "Work",
  featured: "Featured",
  allWork: "All work",
  filterAll: "All",
  watchOn: (platform: string) => `Watch on ${platform}`,
  viewCampaign: "View campaign",
  views: "views",
  likes: "likes",
  // Experience & training
  experienceTitle: "Experience",
  present: "Present",
  trainingTitle: "Training & certifications",
  viewCredential: "View credential",
  // Rates
  ratesTitle: "Rate card",
  startingFrom: "Starting from",
  hireFor: (label: string) => `Hire for ${label}`,
  // Reviews
  reviewsTitle: "Reviews",
  reviewCount: (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`,
  // Connections
  connectionsTitle: "Connections",
  viewAllConnections: "View all",
  // Footer CTA
  ctaTitle: (name: string) => `Want to work with ${name}?`,
  ctaBody: "Send a brief, agree a rate, and pay safely through Aurevia.",
};
