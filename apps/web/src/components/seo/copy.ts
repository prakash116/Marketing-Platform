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
    title: "Someone nearby is searching right now",
    accent: "right now",
    intro:
      "They will call whoever looks open, complete and answered. We make that your shop — on the map, in your own profile, in your own name.",
    searchLabel: "What a customer types",
    searchQuery: "mithai shop near me",
    searchHint: "Open now · Lajpat Nagar",
    primary: "Start free",
    secondary: "See what we work on",
    assurances: ["Your profile, your name", "Real reviews only", "Nothing posted without approval"],
  },

  map: {
    label: "An illustration of a local search result, not a real listing",
    youLabel: "You",
    resultsLabel: "Results nearby",
    results: [
      { name: "Sharma Sweets", meta: "Sweet shop · Open until 9 pm", highlight: true },
      { name: "Gupta Mithai Bhandar", meta: "Sweet shop · Closes soon", highlight: false },
      { name: "Anand Namkeen", meta: "Sweet shop · Hours not listed", highlight: false },
    ],
    note: "The third one is not worse. It is just not filled in.",
  },

  audit: {
    eyebrow: "The first thing we do",
    title: "We look you up the way a customer would",
    accent: "a customer would",
    subtitle:
      "Before anything else, we search for your business on a phone and write down exactly what is wrong. This is a real audit list, shortened.",
    foundLabel: "What we usually find",
    fixedLabel: "What it becomes",
    rows: [
      {
        found: "No profile, or one claimed by someone who left",
        fixed: "Verified in your name, at your address",
      },
      {
        found: "Wrong category, so you never appear",
        fixed: "Right primary category and every service listed",
      },
      {
        found: "Old hours, closed on a festival you were open",
        fixed: "Hours updated before every festival",
      },
      {
        found: "Three different phone numbers across the internet",
        fixed: "One name, address and number everywhere",
      },
      { found: "Last photo uploaded four years ago", fixed: "Fresh photos every month" },
      { found: "Eleven reviews, none answered", fixed: "Every review answered, in your voice" },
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
        title: "Your profile, set up properly",
        text: "The right primary category, every service listed, the area you actually serve, and a description written for a customer rather than for a search engine.",
        detail: "Category · Services · Area · Hours · Photos · Q&A",
      },
      {
        title: "The same details everywhere",
        text: "Name, address and phone matched across Google, Justdial, Facebook and the directories that already list you. Google trusts a business it can confirm.",
        detail: "Google · Justdial · Facebook · Apple Maps · Bing",
      },
      {
        title: "Photos and posts that keep it alive",
        text: "A profile nobody has touched in a year looks shut. Fresh photos and a post before each festival or offer tell Google and customers that you are open.",
        detail: "Monthly photos · Festival posts · Offers",
      },
      {
        title: "Pages people actually search",
        text: "The words your customers type — not the ones you would use — turned into real pages on your site, one for each thing you sell and each area you serve.",
        detail: "One page per service · One per area",
      },
      {
        title: "The technical basics",
        text: "A site that loads on a slow phone, works on a small screen and tells Google what your business is. Not clever tricks — the basics, done.",
        detail: "Speed · Mobile · Business schema",
      },
    ],
  },

  reviews: {
    eyebrow: "Reviews",
    title: "Every review answered, including the bad one",
    accent: "including the bad one",
    subtitle:
      "Most customers judge a shop by how it answers, not by its worst review. We draft the replies in your voice and you approve them.",
    starsLabel: (count: number) => `Rated ${count} out of 5`,
    replyLabel: "Your reply",
    items: [
      {
        author: "Priya S.",
        when: "2 days ago",
        stars: 5,
        text: "Mithai fresh thi aur packing bahut achhi. Diwali ke rush me bhi staff polite tha.",
        reply: "Shukriya Priya ji 🙏 Diwali par aapka bharosa hi hamari asli mithaas hai.",
      },
      {
        author: "Rohit K.",
        when: "1 week ago",
        stars: 2,
        text: "Order ready nahi tha jab pahuncha. 20 minute wait karna pada, koi batane wala bhi nahi tha.",
        reply:
          "Rohit ji, wait ke liye maafi. Us din counter par ek hi staff tha — ab festival days par do rakhte hain. Agli baar order se pehle call kar dijiye, ready milega.",
      },
      {
        author: "Meera T.",
        when: "3 weeks ago",
        stars: 5,
        text: "Gift packing ke liye best. Office ke liye 40 boxes banwaye, sab time par mile.",
        reply: "Bahut shukriya Meera ji — bulk orders ke liye hamesha ek din pehle bata dijiyega.",
      },
    ],
    policy:
      "We never write, buy or incentivise a review. We help you ask the customers you actually served — the only method that lasts.",
  },

  steps: {
    eyebrow: "How it starts",
    title: "From invisible to on the map",
    accent: "on the map",
    subtitle: "The first month is an audit and a clean-up. The months after are upkeep.",
    items: [
      {
        title: "Audit",
        text: "We search for you on a phone and write down everything that is wrong.",
      },
      {
        title: "Claim and clean up",
        text: "The profile is verified in your name and we are added as a manager. Categories, hours, services and photos fixed — and your details corrected everywhere else.",
      },
      {
        title: "Pages and reviews",
        text: "Pages built for what people search, and a way to ask real customers for reviews so there is something to reply to every week.",
      },
      {
        title: "Upkeep and a monthly read",
        text: "Posts, photos, replies and new pages through the year, plus a monthly note on what you are showing up for and what we changed.",
      },
    ],
    photo: {
      alt: "A lit shopfront on a quiet street at dusk with a customer walking in",
      caption: "The whole point of the map listing is the moment after it: somebody walks in.",
    },
    note: "Nothing is posted to your profile before you approve it, and we never write a review for your business.",
  },

  ownership: {
    title: "The profile stays yours",
    items: [
      { title: "Verified in your name", text: "At your address, as your business." },
      {
        title: "Manager access, never your password",
        text: "Granted through Google's own settings.",
      },
      { title: "Removable in a few clicks", text: "Everything you built stays where it is." },
    ],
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
