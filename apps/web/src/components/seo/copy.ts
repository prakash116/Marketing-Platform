/**
 * Every user-facing string on `/features/seo`. English for now; Hindi later.
 *
 * Local search is where honesty matters most. Two rules this copy keeps:
 * no ranking promises, and no suggestion that we write or buy reviews — both
 * are things a customer will ask about, and both have one correct answer.
 */
export const seoCopy = {
  metaTitle: "Google Business Profile and local SEO · Aurevia",
  metaDescription:
    "Be the shop people find on Google Maps. We set up and run your Google Business Profile, keep your details right everywhere, reply to every review and fix the pages people actually search for.",

  hero: {
    eyebrow: "SEO + Google Profile",
    title: "Be the one they find nearby",
    accent: "find nearby",
    intro:
      "When someone searches for what you sell, in your area, you should be on that map. We set up your Google Business Profile properly, keep it alive and fix the pages behind it.",
    pills: [
      "Your profile, your name",
      "Google Maps and Search",
      "Every review answered",
      "Real reviews only",
    ],
    primary: "Start free",
    secondary: "See what we work on",
  },

  preview: {
    label: "Example of a Google Business Profile we keep up to date",
    eyebrow: "Google profile",
    business: "Sharma Sweets · Lajpat Nagar",
    rowsLabel: "Kept complete and current",
    rows: [
      { name: "Category and services", detail: "Sweet shop · Mithai, namkeen, gifting" },
      { name: "Hours and festival timings", detail: "Updated before every festival" },
      { name: "Photos", detail: "Fresh counter and shop photos each month" },
      { name: "Questions", detail: "Answered before a customer has to ask twice" },
    ],
    reviewLabel: "A customer wrote",
    reviewStars: "Rated 5 out of 5",
    reviewText: "Mithai fresh thi aur packing bahut achhi. Diwali ke rush me bhi staff polite tha.",
    replyLabel: "Replied the same day",
    replyText: "Shukriya Priya ji 🙏 Diwali par aapka bharosa hi hamari asli mithaas hai.",
    badge: "Answered in your voice, from your own profile",
  },

  ownership: {
    eyebrow: "Ownership",
    title: "The profile stays yours",
    accent: "stays yours",
    subtitle:
      "Your Google Business Profile is one of the most valuable things your business owns. It stays in your name, and we are only a manager on it.",
    items: [
      {
        title: "Verified in your name",
        text: "The profile is claimed and verified as your business, at your address. We are added as a manager through Google's own settings, so we never need your password.",
      },
      {
        title: "Your reviews, from real customers",
        text: "We never write, buy or incentivise a review. We help you ask the customers you actually served, in the moment they are happiest — which is the only method that lasts.",
      },
      {
        title: "Access you can take back",
        text: "Remove our manager access in a few clicks. The profile, the reviews, the photos and the ranking you have built all stay exactly where they are.",
      },
    ],
  },

  work: {
    eyebrow: "What we work on",
    title: "The things that decide whether you show up",
    accent: "whether you show up",
    subtitle:
      "Local search is less mysterious than it looks. Most of it is upkeep nobody has time for.",
    items: [
      {
        title: "Profile set up properly",
        text: "The right primary category, every service listed, the area you actually serve, and a description written for a customer rather than for a search engine.",
      },
      {
        title: "Your details, the same everywhere",
        text: "Name, address and phone matched across Google, Justdial, Facebook and the directories that already list you. Google trusts a business it can confirm.",
      },
      {
        title: "Photos and posts that keep it alive",
        text: "A profile that has not been touched in a year looks shut. Fresh photos and a post before each festival or offer tell Google and customers you are open.",
      },
      {
        title: "Every review answered",
        text: "Good ones thanked by name, hard ones answered calmly and in public. We draft them in your voice and you approve before anything is posted.",
      },
      {
        title: "Pages people actually search",
        text: "The words your customers type — not the ones you would use — turned into real pages on your site, one for each thing you sell and each area you serve.",
      },
      {
        title: "The technical basics",
        text: "A site that loads on a slow phone, works on a small screen, and tells Google what your business is. Not clever tricks — the basics, done.",
      },
    ],
  },

  steps: {
    eyebrow: "How it starts",
    title: "From invisible to on the map",
    accent: "on the map",
    subtitle: "The first month is an audit and a clean-up. The months after are upkeep.",
    items: [
      {
        title: "Audit",
        text: "We look up your business the way a customer would and write down what is wrong — missing profile, wrong hours, old address, reviews nobody answered, pages that do not exist.",
      },
      {
        title: "Claim and clean up",
        text: "The profile is claimed or verified in your name and we are added as a manager. Categories, services, hours and photos are fixed, and your details are corrected everywhere else.",
      },
      {
        title: "Pages and reviews",
        text: "We build the pages for what people search and set up a way to ask real customers for reviews, so there is something to reply to every week.",
      },
      {
        title: "Upkeep and a monthly read",
        text: "Posts, photos, replies and new pages as the year goes on — plus a monthly note on what you are showing up for and what we changed.",
      },
    ],
    note: "Nothing is posted to your profile before you approve it, and we never write a review for your business.",
  },

  faq: {
    eyebrow: "Questions",
    title: "What businesses ask us first",
    accent: "ask us first",
    subtitle: "Including the two questions every local-SEO page avoids.",
    items: [
      {
        q: "Can you get us to number one on Google?",
        a: "Nobody can promise that, and anyone who does is guessing. What we can do is make sure your profile is complete, your details match everywhere and your reviews are answered — the things Google actually looks at. Where you land depends on your area and your competition.",
      },
      {
        q: "Can you get us more reviews?",
        a: "We can help you ask properly — at the counter, after a delivery, in a WhatsApp message — and make replying easy so people keep writing. We will not write reviews, buy them, or offer a discount for one. That gets profiles suspended, and it is not worth your shop.",
      },
      {
        q: "We got a bad review. Can it be removed?",
        a: "Only if it breaks Google's rules, and we will report it if it does. Otherwise the right move is a calm public reply — most customers judge a business by how it answers, not by one angry review.",
      },
      {
        q: "How long does this take?",
        a: "Profile fixes can show within days. Pages and reviews build over months. We will tell you honestly after the audit what is quick and what is slow for your trade.",
      },
      {
        q: "Do we need a website for this?",
        a: "Not to start. A complete Google profile alone brings calls and directions. A website helps you rank for more, so we usually fix the profile first and build pages after.",
      },
      {
        q: "Who writes the replies to reviews?",
        a: "We draft them in your voice and you approve. Over time most owners let us post the straightforward thank-yous directly and keep approval for anything difficult.",
      },
    ],
  },
} as const;
