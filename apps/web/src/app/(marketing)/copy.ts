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
    ctas: {
      label: "Get started",
      hire: "Hire a creator",
      join: "Become a creator",
    },
    search: {
      label: "Search creators",
      platformLabel: "Platform",
      platforms: { any: "Any platform", INSTAGRAM: "Instagram", YOUTUBE: "YouTube" },
      placeholder: "Search creators by niche, city or name…",
      emptyHint: "Type a niche, city or creator name to search",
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
      viewCta: "View profile",
      verified: "Verified creator",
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
    },
    updated: (date: string) => `Live counts from our database, last updated ${date}.`,
  },

  workflow: {
    eyebrow: "How it works",
    title: "From first search to paid work in five steps",
    accent: "paid work",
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
      accent: "already trust",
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
      accent: "near you",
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
    accent: "real collaborations",
    subtitle:
      "Every review on Aurevia comes from a paid contract that was delivered on the platform. Creators choose whether theirs can be shown here.",
    stackLabel: "Recent five-star reviews",
    reviewOf: (creator: string, business: string) => `${business} on ${creator}`,
    rating: (rating: number) => `Rated ${rating} out of 5`,
    tiles: {
      creators: "Creators ready to hire",
      jobsPosted: "Jobs posted",
      businesses: "Businesses hiring",
    },
    updated: (date: string) => `Counts updated ${date}`,
    points: [
      "Reviews only from paid, delivered contracts",
      "Phone-verified creators with real portfolios",
      "Payment held safely until you approve the work",
    ],
    collageLabel: "Creators on Aurevia",
    badges: {
      verified: "Verified creators",
      rated: "5-star collaborations",
      safe: "Safe payments",
    },
    cta: "Browse creators",
  },

  industries: {
    explore: "Explore creators",
    eyebrow: "Industries",
    title: "Built for the businesses on your street",
    accent: "on your street",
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

  timeBack: {
    eyebrow: "Get your time back",
    title: "One week of DMs, done in an afternoon",
    accent: "in an afternoon",
    subtitle:
      "Finding, briefing and paying creators used to mean chasing people across apps. On Aurevia the whole collaboration is one timeline.",
    timelineLabel: "A typical collaboration on Aurevia",
    steps: [
      {
        day: "Day 1",
        title: "Shortlist & offer",
        text: "Search, compare and send an offer in minutes.",
      },
      {
        day: "Day 2",
        title: "Agree & pay",
        text: "Chat, lock the scope and pay by UPI into escrow.",
      },
      {
        day: "Day 5",
        title: "Content delivered",
        text: "Files land inside the contract for approval.",
      },
      {
        day: "Day 6",
        title: "Released & reviewed",
        text: "Approve, release the payout and leave a review.",
      },
    ],
    cta: "Start free",
  },

  testimonials: {
    eyebrow: "Testimonials",
    title: "What local businesses say",
    accent: "local businesses",
    listLabel: "Testimonials from businesses",
    sampleBadge: "Illustration",
    sampleNote:
      "Marked quotes were written by us to show what a review here looks like; the names and businesses are invented. Real reviews come only from paid contracts.",
    rating: (rating: number) => `Rated ${rating} out of 5`,
    byline: (role: string, business: string, city: string) => `${role}, ${business} · ${city}`,
  },

  pricing: {
    eyebrow: "Pricing",
    title: "Creator rates for every budget",
    accent: "every budget",
    subtitle:
      "Creators set their own rates. These bands help you plan; you only pay when you hire.",
    popular: "Most popular",
    perDeliverable: "per deliverable",
    cta: "See full pricing",
    tiers: [
      {
        key: "basic",
        name: "Basic",
        range: "₹299 – ₹999",
        blurb: "Nano creators for stories and reposts",
        popular: false,
      },
      {
        key: "starter",
        name: "Starter",
        range: "₹1,999 – ₹4,999",
        blurb: "Local reels with real reach in your city",
        popular: true,
      },
      {
        key: "growth",
        name: "Growth",
        range: "₹9,999 – ₹24,999",
        blurb: "Multi-post campaigns with established creators",
        popular: false,
      },
      {
        key: "pro",
        name: "Pro",
        range: "₹35,000+",
        blurb: "Top creators, agencies and long-term deals",
        popular: false,
      },
    ],
  },

  faq: {
    subtitle: "Quick answers about hiring, payments and how Aurevia works.",
    help: {
      title: "Still have a question?",
      text: "Our team replies within a working day, in English or Hindi.",
      cta: "Contact us",
    },
    eyebrow: "FAQ",
    title: "Questions, answered",
    accent: "answered",
    items: [
      {
        q: "Is Aurevia free for businesses?",
        a: "Yes. Searching, shortlisting and posting jobs is free. You pay the creator's fee plus a small platform fee only when you hire.",
      },
      {
        q: "How does payment work?",
        a: "You pay by UPI when the offer is accepted. The money is held safely and released to the creator only after you approve the delivered work.",
      },
      {
        q: "Do I get a GST invoice?",
        a: "Yes. Every payment comes with a GST-compliant invoice you can download from your dashboard.",
      },
      {
        q: "What if the creator doesn't deliver?",
        a: "Nothing is released until you approve. If a contract falls through, the held amount is refunded to you.",
      },
      {
        q: "Which cities and platforms are covered?",
        a: "Creators across India on Instagram and YouTube, with filters for city, niche, language and budget.",
      },
      {
        q: "I'm a creator. What does it cost me?",
        a: "Your portfolio link is free. A platform fee is deducted from each paid job, and payouts go straight to your bank account.",
      },
    ],
  },

  finalCta: {
    eyebrow: "Ready when you are",
    assurances: ["Free to sign up", "No card needed", "Pay only when you hire"],
    title: "Ready to work with local creators?",
    accent: "local creators",
    subtitle: "Free to search, free to post a job. Pay only when you hire.",
    primary: "Start free",
    browse: "Browse creators",
    whatsapp: "Chat on WhatsApp",
    whatsappMessage: "Hi Aurevia, I'd like to know more about hiring local creators.",
  },

  footer: {
    badges: { secure: "Secure UPI escrow", local: "Built for Indian cities" },
    backToTop: "Back to top",
    label: "Site footer",
    tagline: "Hire local creators across India. Pay safely by UPI, see results in one place.",
    columns: [
      {
        title: "For businesses",
        links: [
          { label: "Browse creators", href: "/creators" },
          { label: "Post a job", href: "/signup" },
          { label: "Pricing", href: "/pricing" },
          { label: "Log in", href: "/login" },
        ],
      },
      {
        title: "For creators",
        links: [
          { label: "Create a portfolio", href: "/signup" },
          { label: "Open jobs", href: "/jobs" },
          { label: "Log in", href: "/login" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About", href: "/about" },
          { label: "Blog", href: "/blog" },
          { label: "Help centre", href: "/help" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Terms", href: "/terms" },
          { label: "Privacy", href: "/privacy" },
          { label: "Refunds", href: "/refunds" },
        ],
      },
    ],
    madeIn: "Made in India",
    copyright: (year: number) => `© ${year} Aurevia. All rights reserved.`,
    whatsapp: "Chat on WhatsApp",
    whatsappNote: "Mon–Sat, 10am–7pm IST",
    liveLabel: "Live on Aurevia",
    stats: { creators: "creators", businesses: "businesses", jobsPosted: "jobs posted" },
    industriesLabel: "Popular searches",
    themeLabel: "Theme",
  },

  mobileBar: {
    label: "Quick actions",
    text: "Free to search. Pay only when you hire.",
    cta: "Start free",
  },

  jobs: {
    eyebrow: "Live jobs",
    title: "Businesses hiring right now",
    accent: "right now",
    seeAll: "See all jobs",
    listLabel: "Newest open jobs",
  },
} as const;
