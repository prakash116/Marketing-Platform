/** Copy for /about. Numbers come from the public stats endpoint; nothing here invents one. */
export const aboutCopy = {
  metaTitle: "About Aurevia · Local creators for local businesses",
  metaDescription:
    "Aurevia connects restaurants, salons, gyms, clinics and D2C brands with nearby creators. Briefs, shortlists, delivery and reviews all happen in one place.",

  hero: {
    eyebrow: "About Aurevia",
    title: "Local businesses and local creators, finally on the same page",
    accent: "same page",
    intro:
      "Every neighbourhood has shops worth talking about and people who already film, review and recommend them. Aurevia is where the two meet: a brief goes out, nearby creators apply with a quote, the work is delivered and reviewed in one place.",
    primary: "Browse creators",
    secondary: "See open briefs",
    statsLabel: "Aurevia today",
    stats: {
      creators: "Creators with a public page",
      businesses: "Businesses on the platform",
      jobsPosted: "Briefs posted so far",
    },
    note: "built for India's high streets",
  },

  why: {
    eyebrow: "Why we built it",
    title: "Great local marketing was stuck in DMs",
    accent: "stuck in DMs",
    photo: {
      alt: "A sweet shop, a salon and a mobile store side by side on one lane at golden hour, each owner at the door, a creator filming them from the pavement with a phone on a gimbal",
      caption:
        "Three shops on one lane and the creator who films them all. Every brief on Aurevia starts on a street like this.",
    },
    body: [
      "A café owner who wants a reel has to find a creator, guess a fair price, chase for the files and hope the post goes up. A creator with ten thousand local followers has no way to show nearby businesses what they can do.",
      "We kept hearing the same story from both sides, so we built the piece in the middle: a public brief, a creator profile that proves the work, and a flow that keeps the agreement, the delivery and the review together.",
    ],
    shifts: [
      {
        key: "find",
        before: "Scrolling hashtags and asking friends",
        after: "Search creators by city, platform and category",
      },
      {
        key: "price",
        before: "Guessing what a reel should cost",
        after: "Creators publish rate cards; briefs carry a budget",
      },
      {
        key: "deliver",
        before: "Files, edits and approvals lost in chat",
        after: "One thread per job, from brief to review",
      },
    ],
    beforeLabel: "Before",
    afterLabel: "With Aurevia",
  },

  values: {
    eyebrow: "What we stand for",
    title: "Four things we refuse to compromise on",
    accent: "refuse to compromise",
    items: [
      {
        key: "local",
        title: "Local first",
        body: "Every match starts with where you are. A reel from a creator down the road beats a shout-out from a stranger across the country.",
      },
      {
        key: "fair",
        title: "Fair to creators",
        body: "Rate cards are public and the quote is the creator's own. Nobody is haggled below what they said the work is worth.",
      },
      {
        key: "clear",
        title: "Clear to businesses",
        body: "A brief states the deliverable, the dates and the budget before anyone applies, so there are no surprises later.",
      },
      {
        key: "proof",
        title: "Proof over promises",
        body: "Profiles show real work and real reviews from businesses that booked. Rankings follow delivery, not follower counts.",
      },
    ],
  },

  audiences: {
    eyebrow: "Who it's for",
    title: "One platform, three ways in",
    accent: "three ways in",
    items: [
      {
        key: "business",
        title: "Businesses",
        tagline: "Restaurants, salons, gyms, clinics, retail and D2C brands",
        points: [
          "Post a brief in minutes and set the budget",
          "Shortlist from applicants with real portfolios",
          "Approve delivery and leave a review",
        ],
        cta: "Post a brief",
        href: "/signup",
      },
      {
        key: "creator",
        title: "Creators",
        tagline: "Reel makers, reviewers, models and UGC creators near you",
        points: [
          "A public page that shows your best work",
          "Apply to briefs with your own quote",
          "Reviews that build your reputation locally",
        ],
        cta: "Create a portfolio",
        href: "/signup",
      },
      {
        key: "agency",
        title: "Agencies",
        tagline: "Studios and marketers running campaigns for local clients",
        points: [
          "Post on behalf of your clients",
          "Fill a city-wide campaign with vetted creators",
          "Keep every job's thread in one workspace",
        ],
        cta: "Start as an agency",
        href: "/signup",
      },
    ],
  },

  principles: {
    eyebrow: "How we work",
    title: "Small team, long view",
    accent: "long view",
    photo: {
      alt: "Four people around one table in a small office, one on a phone call, printed sheets and a single laptop between them",
      caption: "One table, one laptop, and every support message read by a person.",
    },
    body: "Aurevia is built in India by a small team that has run local businesses and shot content for them. We ship weekly, read every support message, and only add a feature when both sides of the marketplace asked for it.",
    facts: [
      { key: "made", label: "Made in", value: "India" },
      { key: "lang", label: "Languages", value: "English & Hindi" },
      { key: "support", label: "Support", value: "Real people on WhatsApp" },
    ],
  },
} as const;
