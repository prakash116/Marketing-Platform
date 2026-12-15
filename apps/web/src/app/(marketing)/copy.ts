/** Every user-facing string on the landing page (`/`). English for now; Hindi later. */
export const landingCopy = {
  meta: {
    title: "Hire local creators in India · Aurevia",
    description:
      "Find the right local creator, hire and pay safely by UPI, and see results — all in one place. Free portfolio link and paid work for creators.",
  },

  hero: {
    eyebrow: "Made for local businesses in India",
    titleStart: "Grow your business with",
    titleHighlight: "local creators",
    subtitle: "Find the right creator, hire and pay safely, and see results — all in one place.",
    search: {
      label: "Search creators",
      platformLabel: "Platform",
      platforms: { any: "Any platform", INSTAGRAM: "Instagram", YOUTUBE: "YouTube" },
      placeholder: "Search creators by niche, city or name…",
      submit: "Search",
    },
    chips: {
      label: "Popular searches",
      food: "Food",
      beauty: "Beauty",
      fitness: "Fitness",
      fashion: "Fashion",
      education: "Education",
      under5k: "Under ₹5,000",
      verified: "Verified",
      delhi: "Delhi NCR",
    },
    featured: {
      label: "Featured creators",
      loading: "Loading featured creators",
      from: (price: string) => `From ${price}`,
      rating: (value: string) => `Rated ${value} out of 5`,
      followers: (count: string) => `${count} followers`,
      view: (name: string) => `View ${name}'s portfolio`,
    },
  },

  trust: {
    label: "Trusted by businesses in",
    marqueeLabel: "Cities and categories on Aurevia",
    fallbackChips: [
      "Delhi NCR",
      "Mumbai",
      "Bengaluru",
      "Pune",
      "Hyderabad",
      "Jaipur",
      "Restaurants",
      "Salons",
      "Gyms",
      "Clinics",
      "Retail & D2C",
      "Coaching",
    ],
    statsLabel: "Aurevia in numbers",
    stats: {
      creators: "Creators",
      businesses: "Businesses",
      jobsPosted: "Jobs posted",
      paidOut: "Paid to creators",
    },
  },
} as const;
