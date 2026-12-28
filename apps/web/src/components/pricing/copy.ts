/**
 * Copy for /pricing. The percentages come from the public pricing endpoint at request time;
 * the example amounts in the calculator are only presets the visitor can change.
 */
export const pricingCopy = {
  metaTitle: "Pricing · Aurevia",
  metaDescription:
    "Free to search, shortlist and post briefs. Creators set their own rates; a small platform fee applies only when you hire, with a GST invoice for every payment.",

  hero: {
    eyebrow: "Pricing",
    title: "Free to look. You pay only when you hire.",
    accent: "only when you hire",
    intro:
      "No subscriptions and no listing fees. Creators publish their own rates, you agree a price on a brief, and Aurevia adds one small fee on top with a GST invoice. Creators get paid to their bank account once you approve the work.",
    primary: "Start free",
    secondary: "Browse creators",
    pills: ["No subscription", "No listing fee", "GST invoice on every payment", "Pay by UPI"],
    /** The illustrated example on the right of the hero. The amount is only an example. */
    flow: {
      label: "Example: how a ₹10,000 brief is paid",
      exampleRupees: 10_000,
      brief: {
        eyebrow: "Brief agreed",
        deliverable: "Instagram Reel · 60s",
        parties: "Business + creator",
      },
      business: {
        eyebrow: "Business pays by UPI",
        fee: (pct: number) => `Fee ${pct}%`,
        gst: (pct: number) => `GST ${pct}%`,
        badge: "Held until approved",
      },
      creator: {
        eyebrow: "Creator receives",
        commission: (pct: number) => `Commission ${pct}%`,
        tds: (pct: number) => `TDS ${pct}%`,
        badge: "Paid to bank",
      },
      floating: ["GST invoice", "No subscription", "Approve, then release"],
    },
  },

  calculator: {
    eyebrow: "Do the maths",
    title: "See exactly where every rupee goes",
    accent: "every rupee",
    subtitle:
      "Pick an agreed amount or type your own. Both sides see the same numbers before anyone pays.",
    amountLabel: "Agreed amount (₹)",
    presetsLabel: "Common amounts",
    presets: [1500, 5000, 12000, 25000, 50000],
    business: {
      title: "The business pays",
      agreed: "Creator's agreed amount",
      fee: (pct: number) => `Platform fee (${pct}%)`,
      gst: (pct: number) => `GST on the fee (${pct}%)`,
      total: "Total paid by UPI",
      note: "Held safely and released only after you approve the delivered work.",
    },
    creator: {
      title: "The creator receives",
      agreed: "Agreed amount",
      commission: (pct: number) => `Aurevia commission (${pct}%)`,
      tds: (pct: number) => `TDS (${pct}%)`,
      net: "Paid to bank account",
      note: "TDS is deposited against the creator's PAN, so it counts as tax already paid.",
    },
    rounding: "Amounts are rounded to the nearest rupee for display.",
  },

  /** The photograph between the calculator and the inclusions. */
  photo: {
    src: "/images/pricing/counter.webp",
    alt: "A shopkeeper behind his glass counter holding up his phone with a blank screen while a customer scans the QR stand to pay, shelves of packaged goods behind him",
    caption:
      "Agree a price, pay by UPI, get a GST invoice. The fee sits on top of what you and the creator agreed, never inside it.",
  },

  included: {
    eyebrow: "What's included",
    title: "Everything you need, nothing to unlock",
    accent: "nothing to unlock",
    business: {
      title: "For businesses",
      tagline: "Free until you hire",
      items: [
        "Unlimited search and shortlists",
        "Post as many briefs as you like",
        "Applications with quotes and portfolios",
        "One thread per job: brief, delivery, revisions",
        "UPI payment held until you approve",
        "GST-compliant invoice for every payment",
      ],
      cta: "Post a brief",
      href: "/signup",
    },
    creator: {
      title: "For creators",
      tagline: "Free portfolio, paid work",
      items: [
        "Public portfolio page with your own link",
        "Rate card you control",
        "Apply to open briefs with your own quote",
        "Reviews that build your local reputation",
        "Payout straight to your bank account",
        "Earnings ledger with every deduction shown",
      ],
      cta: "Create a portfolio",
      href: "/signup",
    },
  },

  bands: {
    eyebrow: "Typical creator rates",
    title: "What creators usually charge",
    accent: "usually charge",
    subtitle:
      "Creators set their own prices. These bands are what we see most often, per deliverable, so you can plan a budget before you post.",
    popular: "Most common",
    perDeliverable: "per deliverable",
    cta: "Browse creators in this band",
  },

  faq: {
    eyebrow: "Pricing questions",
    title: "Straight answers on fees",
    accent: "Straight answers",
    subtitle:
      "No fine print. If a number is not on this page, it is not charged. The quick facts update with the live rates.",
    facts: {
      title: "Quick facts",
      rows: {
        monthly: ["Monthly charge", "₹0"],
        listing: ["Listing a brief or portfolio", "₹0"],
        fee: (pct: number): [string, string] => ["Platform fee when you hire", `${pct}%`],
        gst: (pct: number): [string, string] => ["GST, on the fee only", `${pct}%`],
        commission: (pct: number): [string, string] => ["Creator commission", `${pct}%`],
        tds: (pct: number): [string, string] => ["TDS on the creator's payout", `${pct}%`],
      },
      calculator: "Try the calculator",
      start: "Start free",
    },
    items: [
      {
        q: "Is there any monthly charge?",
        a: "No. Businesses and creators both use Aurevia free. The only charge is the platform fee on a job you actually hire for, and the commission on a job a creator actually gets paid for.",
      },
      {
        q: "Who decides the creator's price?",
        a: "The creator. Each creator publishes a rate card, and quotes their own amount when applying to a brief. You agree a final amount together before anything is paid.",
      },
      {
        q: "What is the GST charged on?",
        a: "Only on Aurevia's platform fee, which is the service we supply. The creator's amount is between you and the creator. Every payment comes with a GST invoice you can download.",
      },
      {
        q: "Why is TDS deducted from the creator's payout?",
        a: "Payments for professional services attract TDS under Indian tax law. Aurevia deposits it against the creator's PAN, so it counts as tax already paid.",
      },
      {
        q: "What if the work is not delivered?",
        a: "Nothing is released until you approve. If a contract falls through, the held amount is refunded to you.",
      },
      {
        q: "Can the fees change?",
        a: "The percentages on this page are read live from the platform settings, so what you see here is what applies today. A contract always uses the rates in force when it was paid.",
      },
    ],
  },
} as const;
