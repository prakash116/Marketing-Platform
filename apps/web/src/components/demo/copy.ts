import type { DemoIndustry, DemoSlot } from "@aurevia/shared";

/** Every string on /demo. */
export const demoCopy = {
  metaTitle: "Book a demo · Aurevia",
  metaDescription:
    "A 20-minute call where we look at your shop's WhatsApp, Google profile and social accounts together and tell you what we would do first. No deck, no commitment.",

  hero: {
    eyebrow: "Book a demo",
    title: "Twenty minutes, your shop, no slides",
    accent: "no slides",
    intro:
      "Leave a number and a time. Someone from the team calls, opens your Google profile and Instagram with you on the call, and says plainly what they would do first and what they would not.",
    assurances: ["A call, not a sales deck", "No card, no commitment", "Hindi or English"],
    waLabel: "Or message us on WhatsApp",
  },

  photo: {
    alt: "A shop owner on a phone call at her counter, smiling, a notebook open in front of her with three short points written down",
    caption: "Twenty minutes, a notebook and your own accounts open. That is the whole demo.",
  },

  agenda: {
    eyebrow: "What happens on the call",
    title: "Three things, in order",
    accent: "in order",
    steps: [
      {
        minutes: "0–5",
        title: "What you sell and to whom",
        body: "Your area, your busy days, which channel brings customers today. We listen more than we talk here.",
      },
      {
        minutes: "5–15",
        title: "A look at your accounts",
        body: "Your Google profile, your Instagram, your WhatsApp replies, as a customer sees them. We point out what is missing and what is already working.",
      },
      {
        minutes: "15–20",
        title: "What we would do first",
        body: "One honest answer: whether we are the right fit, which plan would suit, and the first two weeks if you said yes. You decide after the call, not on it.",
      },
    ],
    note: "If we are not a fit, we say so on the call and point you somewhere better.",
    dialUnit: "MIN",
  },

  form: {
    title: "Tell us where to call",
    subtitle: "Takes under a minute. We call within one working day.",
    name: { label: "Your name", placeholder: "e.g. Asha Verma" },
    phone: { label: "Mobile number", placeholder: "98765 43210", hint: "+91" },
    businessName: { label: "Business name", placeholder: "e.g. Verma Family Salon" },
    city: { label: "City (optional)", placeholder: "e.g. Pune" },
    industry: { legend: "What kind of business" },
    industries: {
      restaurants: "Restaurant / café",
      salons: "Salon / spa",
      retail: "Shop / retail",
      clinics: "Clinic",
      gyms: "Gym / studio",
      coaching: "Coaching / school",
      other: "Something else",
    } satisfies Record<DemoIndustry, string>,
    slot: { legend: "When should we call (IST)" },
    slots: {
      morning: "Morning · 10–1",
      afternoon: "Afternoon · 1–4",
      evening: "Evening · 4–7",
    } satisfies Record<DemoSlot, string>,
    note: {
      label: "Anything we should know (optional)",
      placeholder: "e.g. We already run Instagram ourselves; WhatsApp is the mess.",
    },
    submit: "Request the call",
    submitting: "Sending…",
    consent: "We call this number once about this request. Nothing else, no list.",
    errors: {
      phone: "Enter a valid 10-digit mobile number",
      industry: "Pick one",
      slot: "Pick a time",
      failed: "That did not go through. Try again, or message us on WhatsApp.",
      tooMany: "That is a few requests in a row. Give it a minute and try once more.",
    },
  },

  done: {
    eyebrow: "Request received",
    title: "We will call you",
    body: (slot: string) =>
      `Expect a call in the ${slot}, within one working day. If the number rings and you miss it, we try once more and then leave a WhatsApp message.`,
    reference: "Reference",
    meanwhile: "Meanwhile",
    links: [
      { label: "See what we run for your trade", href: "/industries" },
      { label: "Read how the monthly report works", href: "/features/reports" },
      { label: "Browse local creators", href: "/creators" },
    ],
    again: "Send another request",
  },

  whatsappMessage: "Hi Aurevia, I'd like to book a demo for my business.",
} as const;

export const SLOT_WORDS: Record<DemoSlot, string> = {
  morning: "morning",
  afternoon: "afternoon",
  evening: "evening",
};
