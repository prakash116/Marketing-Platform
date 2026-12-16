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

  workflow: {
    eyebrow: "How it works",
    title: "From first search to paid work in five steps",
    subtitle: "Everything happens inside Aurevia, so nothing gets lost in DMs.",
    tabsLabel: "Workflow steps",
    stepLabel: (n: number, total: number) => `Step ${n} of ${total}`,
    steps: [
      {
        key: "find",
        tab: "Find & shortlist",
        title: "Find creators your customers already follow",
        body: "Filter by city, niche, platform and budget. Shortlist the ones that fit, compare them side by side and invite them in one click.",
      },
      {
        key: "brief",
        tab: "Brief or offer",
        title: "Post a job or send a direct offer",
        body: "Describe deliverables, budget and dates once. Creators apply to your job, or you send an offer straight to one you like.",
      },
      {
        key: "chat",
        tab: "Chat & agree",
        title: "Agree on scope in the built-in chat",
        body: "Share references, settle dates and lock the price. Every decision stays on record for both sides.",
      },
      {
        key: "pay",
        tab: "Pay by UPI",
        title: "Pay by UPI, released only when you approve",
        body: "The amount is held safely until the work is delivered. GST invoices are generated for you automatically.",
      },
      {
        key: "deliver",
        tab: "Deliver & review",
        title: "Get the content, then leave a review",
        body: "Creators upload deliverables inside the contract. Approve, release payment and rate the collaboration.",
      },
    ],
    mocks: {
      shortlistTitle: "Your shortlist",
      shortlisted: "Shortlisted",
      from: (price: string) => `From ${price}`,
      offerTitle: "Direct offer",
      offerTo: (name: string) => `Offer to ${name}`,
      offerDeliverable: "1 Instagram Reel · 1 Story",
      offerBudget: "Budget",
      offerSent: "Sent",
      chatMessages: [
        {
          from: "business",
          text: "Hi! Loved your café reels. Could you do one 30s reel for our new menu launch on the 20th?",
        },
        {
          from: "creator",
          text: "Thanks! Yes, the 20th works. I can shoot in the morning and deliver the edit within 48 hours.",
        },
        { from: "business", text: "Perfect. Sending the offer now." },
      ],
      chatAgreed: "Agreed · Reel + Story for ₹6,000",
      payTitle: "Payment",
      payStatus: "Held safely",
      payVia: "Paid by UPI",
      payCreatorFee: "Creator fee",
      payPlatformFee: "Platform fee",
      payGst: "GST (18%)",
      payTotal: "Total",
      payRelease: "Released to the creator when you approve the work.",
      deliverTitle: "Delivered",
      deliverFiles: "2 files · approved",
      reviewLabel: (rating: number) => `Rated ${rating} out of 5`,
    },
  },

  split: {
    label: "Who Aurevia is for",
    business: {
      eyebrow: "For businesses & agencies",
      title: "Hire creators your customers already trust",
      points: [
        "Search verified local creators by city, niche and budget",
        "Pay by UPI into escrow, released only when you approve",
        "GST invoices, contracts and results in one dashboard",
      ],
      cta: "Start hiring free",
      secondary: "Browse creators",
    },
    creator: {
      eyebrow: "For creators",
      title: "Get paid work from brands near you",
      points: [
        "Free portfolio link with your rates and best content",
        "Apply to local jobs or receive direct offers",
        "Payouts straight to your bank after delivery",
      ],
      cta: "Create your free portfolio",
      secondary: "See open jobs",
      earnings: {
        title: "This month",
        amountPaise: 4_250_000,
        delta: "+32 % vs last month",
        jobs: "3 jobs delivered",
        payout: "Next payout in 2 days",
      },
    },
  },

  proof: {
    eyebrow: "Social proof",
    title: "Real reviews from real collaborations",
    subtitle:
      "Every review on Aurevia comes from a paid contract that was delivered on the platform. Creators choose whether theirs can be shown here.",
    stackLabel: "Recent five-star reviews",
    reviewOf: (creator: string, business: string) => `${business} on ${creator}`,
    rating: (rating: number) => `Rated ${rating} out of 5`,
    tiles: {
      creators: "Creators ready to hire",
      paidOut: "Paid to creators so far",
    },
    cta: "Browse creators",
  },

  industries: {
    eyebrow: "Industries",
    title: "Built for the businesses on your street",
    subtitle: "Pick your industry to see creators who already make content like yours.",
    gridLabel: "Browse creators by industry",
    items: [
      {
        key: "food",
        match: "food",
        name: "Restaurants & cafés",
        blurb: "Menu reels, food reviews and launch coverage",
      },
      {
        key: "beauty",
        match: "beauty",
        name: "Salons & beauty",
        blurb: "Makeovers, before-and-afters and tutorials",
      },
      {
        key: "fitness",
        match: "fitness",
        name: "Gyms & fitness",
        blurb: "Transformations, classes and trainer stories",
      },
      {
        key: "fashion",
        match: "fashion",
        name: "Fashion & retail",
        blurb: "Hauls, try-ons and store walkthroughs",
      },
      {
        key: "education",
        match: "education",
        name: "Coaching & education",
        blurb: "Explainers, student stories and open days",
      },
      {
        key: "home",
        match: "home",
        name: "Home & real estate",
        blurb: "Property tours, decor and neighbourhood guides",
      },
    ],
  },

  jobs: {
    eyebrow: "Live jobs",
    title: "Businesses hiring right now",
    seeAll: "See all jobs",
    listLabel: "Newest open jobs",
  },
} as const;
