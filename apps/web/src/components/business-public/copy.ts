/** User-facing strings for the public business page (`/b/[slug]`). */
export const businessPageCopy = {
  notFoundTitle: "Business not found",
  metaDescription: (name: string, category: string | null, city: string | null) =>
    [`${name} hires creators on Aurevia`, category, city].filter(Boolean).join(" · "),
  coverAlt: "Cover image",
  logoAlt: (name: string) => `${name} logo`,
  verified: "Verified",
  sharedText: (name: string) => `Check out ${name} on Aurevia`,

  actions: {
    connect: "Connect",
    connected: "Connected",
    requestSent: "Request sent",
    connectSent: (name: string) => `Connection request sent to ${name}.`,
    connectFailed: "Couldn't send the request. Please try again.",
    message: "Message",
    messageNamed: (name: string) => `Message ${name}`,
    viewJobs: "View open jobs",
    editProfile: "Edit profile",
    postJob: "Post a job",
    messageLocked: "Apply to one of their jobs or connect first to message them.",
  },

  stats: {
    label: "Business stats",
    noRating: "New",
    jobsPosted: "Jobs posted",
    creatorsHired: "Creators hired",
    rating: "Rating",
    reviews: (count: number) => `${count} review${count === 1 ? "" : "s"}`,
    connections: "Connections",
    founded: "Founded",
    team: "Team",
  },

  nav: { label: "On this page" },
  socials: {
    instagram: "Instagram",
    youtube: "YouTube",
    facebook: "Facebook",
    linkedin: "LinkedIn",
    x: "X",
  },
  sections: {
    about: "About",
    openJobs: "Open jobs",
    collaborations: "Past collaborations",
    reviews: "Reviews from creators",
    connections: "Connections",
  },

  about: {
    languages: "Works in",
    website: "Website",
    empty: "This business hasn't written an introduction yet.",
  },

  jobs: {
    count: (count: number) => `${count} open`,
    empty: "No open jobs right now. Connect to hear when they post the next one.",
    budget: "Budget",
    applyBy: (date: string) => `Apply by ${date}`,
    remote: "Remote",
    view: (title: string) => `View job: ${title}`,
    seeAll: "See all jobs",
    apply: "Apply",
    details: "Details",
    budgetRange: (min: string, max: string) => (min === max ? min : `${min} – ${max}`),
  },

  collaborations: {
    empty: "No completed collaborations yet.",
    with: (title: string) => `for “${title}”`,
    completed: (date: string) => `Completed ${date}`,
  },

  reviews: {
    starsLabel: (value: number) => `${value} out of 5 stars`,
    outOf: "out of 5",
    empty: "No reviews yet. Reviews appear here once creators finish work with this business.",
  },

  connections: {
    empty: "No connections yet.",
    count: (count: number) => `${count} connection${count === 1 ? "" : "s"}`,
    view: (name: string) => `View ${name}`,
  },

  cta: {
    title: (name: string) => `Want to work with ${name}?`,
    body: "Apply to their open jobs, or connect so they can invite you to the next one.",
    selfTitle: "This is how creators see your business",
    selfBody: "Keep your profile fresh and post jobs to reach the right creators.",
  },
};
