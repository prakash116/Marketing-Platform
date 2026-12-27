/** Every string on /features, the index of the five feature pages plus creators. */
export const featuresIndexCopy = {
  metaTitle: "Everything we run for a local business · Aurevia",
  metaDescription:
    "WhatsApp, social posts, Meta and Google ads, local creators, Google Business Profile and one monthly report. Each one explained on its own page; this is the map.",

  hero: {
    eyebrow: "All features",
    title: "Six things, one team, your accounts",
    accent: "your accounts",
    intro:
      "Each feature below has its own page that says exactly what we do, what we will not do and what a month looks like. Pick the one you came for, or read down the list.",
    jumpLabel: "Jump to a feature",
  },

  rowLabels: {
    runs: "What we run",
    open: "Read the full page",
    madeFor: "Made for",
  },

  features: [
    {
      id: "whatsapp",
      href: "/features/whatsapp",
      eyebrow: "WhatsApp",
      title: "Replies, reminders and offers from your own number",
      accent: "your own number",
      summary:
        "A chatbot for the questions you answer forty times a day, order and booking alerts, offer broadcasts to people who opted in, and one shared inbox for the team.",
      runs: [
        "Business API set up on a number you own",
        "Chatbot flows written for your menu, prices and hours",
        "Broadcasts to opted-in lists, never bought ones",
      ],
      madeFor: ["Restaurants", "Salons", "Clinics"],
      image: {
        src: "/images/features/whatsapp-counter.webp",
        alt: "A shop counter with a phone showing WhatsApp replies",
      },
    },
    {
      id: "social",
      href: "/features/social",
      eyebrow: "Social posts",
      title: "A month of posts, planned and published",
      accent: "planned and published",
      summary:
        "We plan the calendar, design the creatives from your photos and publish to Facebook, Instagram, YouTube and your Google profile at the right size for each.",
      runs: [
        "A monthly calendar you approve before anything goes out",
        "Designs from your own photos, in your own colours",
        "Published from your accounts, so the followers stay yours",
      ],
      madeFor: ["Retail", "Salons", "Gyms"],
      image: {
        src: "/images/features/social-shoot.webp",
        alt: "A phone on a small tripod filming a product on a table",
      },
    },
    {
      id: "ads",
      href: "/features/ads",
      eyebrow: "Meta + Google ads",
      title: "Ads set up properly, in your own ad account",
      accent: "set up properly",
      summary:
        "Tracking first, then the right area and audience, then creatives that get swapped when they tire. You see every rupee of spend in your own account.",
      runs: [
        "Pixel, conversions and call tracking before the first rupee",
        "Radius and audience built around where your customers live",
        "Weekly creative changes with the reason written down",
      ],
      madeFor: ["Clinics", "Coaching", "Retail"],
      image: {
        src: "/images/features/ads-setup.webp",
        alt: "A laptop showing an ad campaign set-up screen",
      },
    },
    {
      id: "creators",
      href: "/creators",
      eyebrow: "Local creators",
      title: "Creators from your city, hired and paid through one place",
      accent: "your city",
      summary:
        "Search by city, niche and language, see real work, send a brief and pay by UPI into escrow. The money moves only when you approve the delivery.",
      runs: [
        "Profiles with rates, samples and reviews from other businesses",
        "One brief, one contract, one place to see the delivery",
        "GST invoice on every payment",
      ],
      madeFor: ["Restaurants", "Gyms", "Retail"],
      image: {
        src: "/images/landing/creators.jpg",
        alt: "A creator filming a short video in a café",
      },
    },
    {
      id: "seo",
      href: "/features/seo",
      eyebrow: "SEO + Google Profile",
      title: "The shop that looks open, complete and answered",
      accent: "open, complete and answered",
      summary:
        "Your Google Business Profile verified in your name, filled in properly, photographed, kept current, and every review answered within a day.",
      runs: [
        "Verification and ownership in your name, not ours",
        "Hours, services, photos and posts kept current",
        "Honest review replies, never written or bought reviews",
      ],
      madeFor: ["Clinics", "Restaurants", "Salons"],
      image: {
        src: "/images/features/seo-shopfront.webp",
        alt: "A shopfront photographed for a Google profile",
      },
    },
    {
      id: "reports",
      href: "/features/reports",
      eyebrow: "Reports",
      title: "One page a month that says what happened",
      accent: "what happened",
      summary:
        "What went out, what came back, what we changed and why. Every number traceable to an account you own, with a short note in plain words on top.",
      runs: [
        "Every channel on one page, in rupees where it applies",
        "A plain-words note on what we would do next month",
        "Links to the source in your own accounts",
      ],
      madeFor: ["Every trade"],
      image: {
        src: "/images/features/reports-read.webp",
        alt: "A printed monthly report being read at a desk",
      },
    },
  ],

  month: {
    eyebrow: "How they fit together",
    title: "A month, roughly",
    accent: "roughly",
    subtitle:
      "A drawn example of how the features share one month. Real plans differ by trade and plan; this is the shape, not a promise.",
    weeks: [
      { label: "Week 1", items: ["Calendar approved", "Profile updated", "Ad creatives swapped"] },
      {
        label: "Week 2",
        items: ["Posts going out", "Broadcast to opted-in list", "Creator brief sent"],
      },
      {
        label: "Week 3",
        items: ["Reviews answered", "Ad audience tuned", "Creator delivery approved"],
      },
      {
        label: "Week 4",
        items: ["Report drafted", "Next month's calendar", "Call to walk through it"],
      },
    ],
    sampleBadge: "Sample",
  },
} as const;

export type FeatureIndexRow = (typeof featuresIndexCopy.features)[number];
