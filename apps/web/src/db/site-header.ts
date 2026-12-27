import type { SiteHeaderData } from "@/types/site";

/**
 * Mock record for `GET /site/header`, the public-site header and navigation.
 * Read only through `getSiteHeader()` in `src/lib/api/site.ts`; delete this
 * file once that function calls the real API.
 */

const industryTitles = ["Restaurants", "Salons", "Retail", "Clinics", "Gyms", "Coaching"];

export const siteHeaderRecord: SiteHeaderData = {
  nav: [
    {
      kind: "menu",
      id: "features",
      title: "Features",
      columnMajor: true,
      items: [
        {
          icon: "message-circle",
          title: "WhatsApp",
          description: "Chatbot, team inbox and broadcasts",
          href: "/features/whatsapp",
        },
        {
          icon: "calendar-days",
          title: "Social posts",
          description: "Plan, design and auto-post to FB + Instagram",
          href: "/features/social",
        },
        {
          icon: "megaphone",
          title: "Ads (Meta + Google)",
          description: "Run ads; we manage them on Growth + Pro",
          href: "/features/ads",
        },
        {
          icon: "users",
          title: "Creators",
          description: "Explore local influencers and their work",
          href: "/creators",
        },
        {
          icon: "map-pin",
          title: "SEO + Google Profile",
          description: "Rank on Google Maps, reply to reviews",
          href: "/features/seo",
        },
        {
          icon: "chart-column",
          title: "Reports",
          description: "One report for every channel, in ₹",
          href: "/features/reports",
        },
      ],
      footer: {
        text: `Made for: ${industryTitles.join(" · ")}`,
        cta: { title: "All features", href: "/features" },
      },
      promo: {
        icon: "smartphone",
        title: "See it on a call",
        description: "Twenty minutes on your own accounts, no slides.",
        cta: { title: "Book a demo", href: "/demo" },
      },
    },
    {
      kind: "menu",
      id: "industries",
      title: "Industries",
      items: [
        {
          icon: "utensils-crossed",
          title: "Restaurants",
          description: "Fill tables with WhatsApp offers and reviews",
          href: "/industries/restaurants",
        },
        {
          icon: "scissors",
          title: "Salons",
          description: "Bookings, reminders and before/after posts",
          href: "/industries/salons",
        },
        {
          icon: "shopping-bag",
          title: "Retail",
          description: "Festive sales, catalogues and more walk-ins",
          href: "/industries/retail",
        },
        {
          icon: "stethoscope",
          title: "Clinics",
          description: "Appointment reminders and Google reviews",
          href: "/industries/clinics",
        },
        {
          icon: "dumbbell",
          title: "Gyms",
          description: "Trial sign-ups, renewals and member chats",
          href: "/industries/gyms",
        },
        {
          icon: "graduation-cap",
          title: "Coaching",
          description: "Admissions, demo classes and parent updates",
          href: "/industries/coaching",
        },
      ],
      footer: {
        text: "Not listed? We work with every kind of local business.",
        cta: { title: "All industries", href: "/industries" },
      },
      promo: {
        icon: "book-open",
        title: "A sweet shop's Diwali, drawn out",
        description: "A worked example: four weeks of WhatsApp orders, step by step.",
        cta: { title: "Read the example", href: "/case-studies/sharma-sweets" },
      },
    },
    { kind: "link", title: "Pricing", href: "/pricing", prefetch: true },
    { kind: "link", title: "Creators", href: "/creators" },
    { kind: "link", title: "Jobs", href: "/jobs" },
    {
      kind: "menu",
      id: "resources",
      title: "Resources",
      holdsAbout: true,
      items: [
        {
          icon: "book-open",
          title: "Blog",
          description: "Marketing tips for local businesses",
          href: "/blog",
        },
        {
          icon: "life-buoy",
          title: "Help centre",
          description: "Guides, FAQs and setup help",
          href: "/help",
        },
        {
          icon: "file-text",
          title: "Worked examples",
          description: "How a campaign runs, week by week",
          href: "/case-studies",
        },
        {
          icon: "layout-template",
          title: "Templates",
          description: "Ready posts, ads and WhatsApp messages",
          href: "/templates",
        },
      ],
      footer: {
        text: "Guides for the owner, in plain words.",
        cta: { title: "Visit the blog", href: "/blog" },
      },
      promo: {
        icon: "gift",
        title: "Free templates",
        description: "Ready WhatsApp messages, captions and ad copy to copy.",
        cta: { title: "Get the templates", href: "/templates" },
      },
    },
    { kind: "link", title: "About", href: "/about" },
  ],
  about: {
    icon: "info",
    title: "About",
    description: "Our story and the team behind it",
    href: "/about",
  },
  // TODO: real WhatsApp business number (wa.me/<countrycode><number>).
  whatsappUrl: "https://wa.me/",
};
