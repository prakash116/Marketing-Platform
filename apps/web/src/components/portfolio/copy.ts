/** User-facing strings for the public portfolio components (`components/portfolio`). */

export const heroCopy = {
  verified: "Verified",
  openToWork: "Open to work",
  bookedTill: (date: string) => `Booked till ${date}`,
  notAvailable: "Not taking new work",
  hireMe: "Hire me",
  editPortfolio: "Edit portfolio",
  connect: "Connect",
  requestSent: "Request sent",
  connected: "Connected",
  connectFailed: "Couldn't send the request. Try again.",
  connectSent: (name: string) => `Request sent to ${name}.`,
  message: "Message",
  messageNamed: (name: string) => `Message ${name}`,
  loginToHire: "Log in to hire",
  stats: {
    followers: "Followers",
    projects: "Projects",
    clients: "Clients",
    connections: "Connections",
    rating: "Rating",
  },
  ratingOutOf: (avg: number, count: number) =>
    `${avg.toFixed(1)} out of 5 from ${count} ${count === 1 ? "review" : "reviews"}`,
  avatarAlt: (name: string) => `${name}'s photo`,
  coverAlt: "",
  platformsLabel: "Platforms",
};

export const shareCopy = {
  share: "Share",
  copied: "Copied",
  copyLink: "Copy link",
  whatsApp: "Share on WhatsApp",
  text: (name: string) => `Check out ${name} on Aurevia:`,
};

export const hireCopy = {
  title: (name: string) => `Hire ${name}`,
  subtitle: "Invite them to one of your open jobs. They can accept or reply with a quote.",
  pickJob: "Which job?",
  loadingJobs: "Loading your jobs…",
  noJobs: "You have no open jobs yet. Post one first, then invite creators to it.",
  postJob: "Post a job",
  applicants: (n: number) => `${n} ${n === 1 ? "applicant" : "applicants"}`,
  messageLabel: "Message (optional)",
  messagePlaceholder: "Tell them what you have in mind.",
  draftFor: (deliverable: string) => `Hi! I'd like to book you for: ${deliverable}.`,
  sendInvite: "Send invite",
  cancel: "Cancel",
  failed: "Could not send the invite. Please try again.",
  sentTitle: "Invite sent",
  sentBody: (name: string) => `${name} will see it in their inbox and can reply in chat.`,
  done: "Done",
};

export const navCopy = {
  label: "On this page",
};

export const aboutCopy = {
  title: "About",
  niche: "Niche",
  languages: "Languages",
  availableFor: "Available for",
  workModes: { REMOTE: "Remote", ON_SITE: "On-site", TRAVEL: "Will travel" } as const,
  audienceTitle: "Audience snapshot",
  audienceNote: "Self-reported by the creator",
  topCities: "Top cities",
  ageRange: "Age range",
  genderSplit: "Audience",
  female: "Women",
  male: "Men",
  other: "Other",
};

export const socialCopy = {
  title: "Social",
  primary: "Primary",
  followers: "followers",
  openOn: (platform: string, handle: string) => `Open ${platform} (@${handle})`,
};

export const workCopy = {
  title: "Work",
  count: (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`,
  featured: "Featured",
  filtersLabel: "Filter work",
  filterAll: "All",
  buckets: { image: "Photos", video: "Videos & reels", campaign: "Campaigns" } as const,
  filterEmpty: "Nothing in this filter yet.",
  watchOn: (platform: string) => `Watch on ${platform}`,
  openImage: (title: string | null) => (title ? `Open "${title}"` : "Open image"),
  untitled: "Untitled",
};

export const experienceCopy = {
  title: "Experience",
  present: "Present",
};

export const trainingCopy = {
  title: "Training & certifications",
  viewCredential: "View credential",
  certificateAlt: (name: string) => `Certificate: ${name}`,
};

export const ratesCopy = {
  title: "Rate card",
  startingFrom: "Starting from",
  hire: "Hire",
  hireFor: (label: string) => `Hire for ${label}`,
};

export const reviewsCopy = {
  title: "Reviews",
  count: (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`,
  starsLabel: (value: number) => `${value} out of 5 stars`,
};

export const connectionsCopy = {
  title: "Connections",
  count: (n: number) => `${n} ${n === 1 ? "connection" : "connections"}`,
  view: (name: string) => `View ${name}`,
};

export const ctaCopy = {
  eyebrow: "Let's make something",
  title: (name: string) => `Want to work with ${name}?`,
  body: "Send a brief, agree a rate, and pay safely through Aurevia.",
  assurance: "UPI escrow · released only when you approve",
};

export const sidebarCopy = {
  title: "Work with",
  startingFrom: "Rates start from",
  perDeliverable: "per deliverable",
  availability: "Availability",
  basedIn: "Based in",
  speaks: "Speaks",
  worksAs: "Works",
  reach: "Total reach",
  jumpTo: "Jump to",
  rates: "See rate card",
};
