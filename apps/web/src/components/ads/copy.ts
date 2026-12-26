/**
 * Every user-facing string on `/features/ads`. English for now; Hindi later.
 *
 * Same promise as the WhatsApp and social pages: we do the work, the account
 * stays the customer's. Ads add one more thing a business worries about — the
 * money — so say plainly that Meta and Google charge their card directly and
 * that we never hold a budget.
 *
 * Describe only what we do today. No invented result numbers: a page that
 * promises leads per rupee is a page we cannot stand behind.
 */
export const adsCopy = {
  metaTitle: "Meta and Google ads, set up and managed · Aurevia",
  metaDescription:
    "We set your ads up end to end — ad account, tracking, audiences, creatives and campaigns on Meta and Google — and run them for you. The ad account and the budget stay in your name.",

  hero: {
    eyebrow: "Meta + Google ads",
    title: "Ads that are set up properly",
    accent: "set up properly",
    intro:
      "Most small-business ads fail before anyone sees them — no tracking, the wrong area, one tired creative. We set the whole thing up in your own ad account and run it for you.",
    pills: [
      "Your ad account, your card",
      "Meta and Google",
      "Tracking from day one",
      "Leads straight to WhatsApp",
    ],
    primary: "Start free",
    secondary: "See what we set up",
  },

  ads: {
    label: "Illustrations of the two ad formats we run, drawn rather than screenshotted",
    feed: {
      kind: "Feed and Reels",
      platform: "Meta",
      business: "Gupta Dental · Rohini",
      sponsored: "Sponsored",
      headline: "Braces consultation, Rohini",
      body: "Book a check-up this week. Sector 7, open till 8 pm.",
      cta: "Book now",
    },
    search: {
      kind: "Search",
      platform: "Google",
      query: "dentist near me rohini",
      badge: "Ad",
      url: "guptadental.in › braces",
      headline: "Braces & Aligners in Rohini — Open Till 8 pm",
      body: "Same-week consultation. Walk in or book on WhatsApp. Sector 7, Rohini.",
      links: ["Call", "Directions", "WhatsApp"],
    },
    note: "One wants attention. The other is already looking for you. They are written differently.",
  },

  funnel: {
    eyebrow: "Where the money goes",
    title: "Four places an ad budget quietly leaks",
    accent: "quietly leaks",
    subtitle:
      "Each stage loses people. We work on the stages, not on the ad alone — that is why tracking comes before spending.",
    stages: [
      {
        stage: "Shown",
        text: "Wrong area, wrong language, wrong hours — and the budget is gone before anyone relevant sees it.",
        fix: "Audiences built for your locality and the languages your customers search in",
      },
      {
        stage: "Clicked",
        text: "One tired creative stops working within days, and the cost per click climbs quietly.",
        fix: "Several creatives and headlines, rotated and replaced before they go stale",
      },
      {
        stage: "Landed",
        text: "A slow page, or one that answers a different question than the ad asked.",
        fix: "The page matched to the ad, and fast on a cheap phone",
      },
      {
        stage: "Enquired",
        text: "The form goes to an inbox nobody opens, and the lead is cold by the time it is seen.",
        fix: "The enquiry sent where you will actually answer it, with the details attached",
      },
    ],
    note: "Without conversion tracking, none of these four can be told apart. That is why we install it first.",
  },

  ownership: {
    eyebrow: "Ownership",
    title: "The ad account stays yours",
    accent: "stays yours",
    subtitle:
      "We are added as a partner on your ad account. The account, the page, the pixel and the spend history all stay in your business name.",
    items: [
      {
        title: "Your card pays Meta and Google",
        text: "The budget is billed by Meta and Google straight to your own card. We never hold it, never top it up and never take a cut of it.",
      },
      {
        title: "Your pixel, your data",
        text: "The tracking we install sits on your website and feeds your ad account. Everything it has learned about your customers stays with you.",
      },
      {
        title: "Access you can take back",
        text: "Partner access is granted through Meta Business Manager and Google Ads, so we never see your password. Remove it any time and the campaigns stay where they are.",
      },
    ],
  },

  setup: {
    eyebrow: "What we set up",
    title: "Everything that has to be right before a rupee is spent",
    accent: "before a rupee is spent",
    subtitle: "This is the part most businesses skip, and it is the reason their ads never work.",
    items: [
      {
        title: "Ad account and billing",
        text: "Business Manager and Google Ads opened or cleaned up in your name, with your card on file and the right people given access.",
      },
      {
        title: "Conversion tracking",
        text: "Meta pixel and Google tag installed and tested, so a call, a form or a WhatsApp message is counted — not just clicks.",
      },
      {
        title: "Audiences for your area",
        text: "Your locality and the pin codes around it, the languages your customers actually search in, and the people who already visited your site.",
      },
      {
        title: "Creatives and ad copy",
        text: "Images, short videos, headlines and offers written in Hindi, English or Hinglish — several versions, so one tired ad is never the whole campaign.",
      },
      {
        title: "Campaigns on both platforms",
        text: "Meta for people who were not looking for you yet, Google for the ones already searching. Structured so the two do not bid against each other.",
      },
      {
        title: "Where the enquiry lands",
        text: "A form, a call button or a WhatsApp message — pointed at the place you will actually answer, with the lead's details attached.",
      },
    ],
  },

  steps: {
    eyebrow: "How it starts",
    title: "From no ads to a campaign you approved",
    accent: "you approved",
    subtitle: "The first campaign takes the longest, because that is when we learn your business.",
    items: [
      {
        title: "Goal call",
        text: "What you sell, what one new customer is worth to you and what you want more of — enquiries, bookings or walk-ins. We agree a monthly budget you are comfortable with.",
      },
      {
        title: "Access and tracking",
        text: "You add us as a partner on your ad accounts through Meta's and Google's own settings. We install the pixel and the tag and test that a real enquiry is counted.",
      },
      {
        title: "First campaign, your approval",
        text: "We build the audiences, write the ads and design the creatives, then show you everything. Nothing goes live until you say yes.",
      },
      {
        title: "Live, then adjusted",
        text: "We watch what is working, turn off what is not and bring you a monthly read in plain words — what ran, what came in and what we are changing.",
      },
    ],
    photo: {
      alt: "A shop owner and a marketing consultant going through a campaign together on a laptop",
      caption:
        "The first campaign is built with you, at your counter, not sent over as a surprise.",
    },
    note: "Nothing goes live without your approval, and Meta and Google charge the budget to your own card.",
  },

  practice: {
    eyebrow: "In practice",
    title: "What the work actually looks like",
    accent: "actually looks like",
    subtitle: "Two moments that are not a dashboard.",
    items: [
      {
        alt: "Two colleagues at a desk going through printed performance charts together",
        title: "The monthly read",
        text: "We sit with what ran, what it cost and what came in, and write it up in plain words — so the next month is a decision, not a guess.",
      },
      {
        alt: "Customers walking into a neighbourhood shop while the owner greets them",
        title: "The part that matters",
        text: "Clicks are not the point. The point is the person who walks in, calls, or messages because they saw you.",
      },
    ],
  },

  faq: {
    eyebrow: "Questions",
    title: "What businesses ask us first",
    accent: "ask us first",
    subtitle: "The honest answers, including the ones about money.",
    items: [
      {
        q: "Whose ad account is it?",
        a: "Yours. We open it in your business name or take partner access on the one you already have. If you stop working with us, the account, the pixel and the whole spend history stay with you.",
      },
      {
        q: "Do you take the ad budget from us?",
        a: "No. Meta and Google bill your own card directly for whatever the ads spend. We never hold your budget and we do not take a percentage of it.",
      },
      {
        q: "How much should we spend?",
        a: "We work it out on the goal call from what one new customer is worth to you and the area you want to cover. You set the monthly limit and you can change it whenever you like.",
      },
      {
        q: "Can you promise how many leads we will get?",
        a: "No, and be careful with anyone who does. What we can promise is that the tracking is correct, so after the first month you can see exactly what the ads brought in and decide from real numbers.",
      },
      {
        q: "Do we have to give you our password?",
        a: "Never. Meta Business Manager and Google Ads both have partner access built in. You grant it from your own account and you can remove it in a few clicks.",
      },
      {
        q: "We already ran ads and they did not work. Now what?",
        a: "We audit what is there first — most of the time the tracking was never installed, so nobody could tell which ads worked. We fix that before spending anything new.",
      },
    ],
  },
} as const;
