import type { HeroSlide } from "@/types/site";

/**
 * Mock record for `GET /site/hero-slides`, the landing page carousel.
 * Read only through `getHeroSlides()` in `src/lib/api/site.ts`.
 *
 * Product preview metrics remain illustrative, not real customer results.
 * Banner photos are derived from the four references supplied for this page.
 */
export const heroSlidesRecord: HeroSlide[] = [
  {
    id: "business",
    tabLabel: "Business",
    eyebrow: "For businesses",
    title: "Turn local potential into",
    highlight: "lasting business growth",
    description:
      "Aurevia helps businesses reach customers, collaborate with creators, and track marketing performance.",
    points: [
      "Reach relevant customers through targeted campaigns.",
      "Find local creators who fit your brand.",
      "Simplify campaign management in one workspace.",
      "Measure what matters: spending, leads and results.",
    ],
    primaryCta: { title: "Start free", href: "/signup" },
    secondaryCta: { title: "Book a demo", href: "/demo" },
    image: {
      src: "/images/landing/hero-business-v2.webp",
      alt: "A textile shop owner smiling behind a counter of colourful fabrics",
      width: 1448,
      height: 1086,
    },
    visual: {
      metricLabel: "Ad results this week",
      metricValue: "+38% leads",
      metricBadge: "38%",
      bars: [30, 42, 36, 55, 48, 70, 100],
      cards: [
        {
          icon: "message-circle",
          tone: "success",
          title: "New WhatsApp order",
          meta: "Ravi Gupta · ₹640 · 2 min ago",
        },
        {
          icon: "image",
          tone: "primary",
          title: "Post published to Instagram",
          meta: "1.2k reach · 86 likes",
        },
      ],
    },
  },
  {
    id: "creators",
    tabLabel: "Creators",
    eyebrow: "Creator collaborations",
    title: "Grow your business",
    highlight: "with the right creators",
    description:
      "Aurevia connects businesses with relevant creators to share authentic stories and measure campaign results.",
    points: [
      "Find your match: Discover creators relevant to your audience.",
      "Showcase your products: Bring your brand to life through engaging content.",
      "Simplify collaborations: Manage briefs, content and approvals together.",
      "Measure campaign performance: Track reach, engagement and results.",
    ],
    primaryCta: { title: "Browse creators", href: "/creators" },
    secondaryCta: { title: "Start free", href: "/signup" },
    image: {
      src: "/images/landing/hero-creators-v2.webp",
      alt: "A creator filming a cafe video with a phone on a tripod",
      width: 1448,
      height: 1086,
    },
    visual: {
      metricLabel: "Creator discovery",
      metricValue: "Find your fit",
      metricBadge: "Local talent",
      bars: [20, 35, 30, 50, 45, 65, 90],
      cards: [
        {
          icon: "megaphone",
          tone: "accent",
          title: "Creator shortlist ready",
          meta: "Local talent · ready to review",
        },
        {
          icon: "badge-indian-rupee",
          tone: "success",
          title: "Campaign brief approved",
          meta: "Content collaboration · in progress",
        },
      ],
    },
  },
  {
    id: "agencies",
    tabLabel: "Agencies",
    eyebrow: "For agencies",
    title: "Grow your agency.",
    highlight: "Deliver more for clients.",
    description:
      "Manage client campaigns, collaborate with creators, and track results in one connected workspace.",
    points: [
      "Simplify campaign management: Organise client campaigns in one place.",
      "Find relevant creators: Match each brand with suitable talent.",
      "Speed up approvals: Keep briefs, feedback, and content together.",
      "Measure what matters: Track campaign budgets, performance, and results.",
    ],
    primaryCta: { title: "Start as an agency", href: "/signup?as=agency" },
    secondaryCta: { title: "Book a demo", href: "/demo" },
    image: {
      src: "/images/landing/hero-agencies-v2.webp",
      alt: "An agency team collaborating around a laptop and campaign materials",
      width: 1448,
      height: 1086,
    },
    visual: {
      metricLabel: "Active clients",
      metricValue: "12 clients",
      metricBadge: "+3",
      bars: [40, 45, 50, 55, 62, 70, 85],
      cards: [
        {
          icon: "file-text",
          tone: "info",
          title: "Monthly report sent",
          meta: "FitZone Gym · 3 channels",
        },
        {
          icon: "briefcase-business",
          tone: "primary",
          title: "Campaign live",
          meta: "Glow Salon · Meta + Google",
        },
      ],
    },
  },
  {
    id: "services",
    tabLabel: "Tech services",
    tabShortLabel: "Services",
    eyebrow: "For tech services",
    title: "Turn your tech expertise",
    highlight: "into business growth",
    description:
      "Showcase your services, attract business clients, and manage marketing campaigns through Aurevia.",
    points: [
      "Showcase expertise: Highlight your services, portfolio, and success stories.",
      "Reach relevant clients: Connect with businesses seeking technology solutions.",
      "Simplify marketing: Manage campaigns across channels in one workspace.",
      "Measure results: Track campaign performance, budgets, and enquiries.",
    ],
    primaryCta: { title: "Book a free call", href: "/demo" },
    secondaryCta: { title: "See services", href: "/services" },
    image: {
      src: "/images/landing/hero-tech-v2.webp",
      alt: "Technology specialists working together at a desktop computer",
      width: 1448,
      height: 1086,
    },
    visual: {
      metricLabel: "Service portfolio",
      metricValue: "Ready to share",
      metricBadge: "Published",
      bars: [30, 45, 60, 80],
      cards: [
        {
          icon: "search",
          tone: "success",
          title: "Expertise showcased",
          meta: "Services · portfolio · results",
        },
        {
          icon: "send",
          tone: "accent",
          title: "New client enquiry",
          meta: "Business opportunity · today",
        },
      ],
    },
  },
];
