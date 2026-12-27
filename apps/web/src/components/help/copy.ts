/** Every string on /help. Answers avoid rates and amounts: those live on /pricing. */
export const helpCopy = {
  metaTitle: "Help centre · Aurevia",
  metaDescription:
    "Short answers on getting started, hiring creators, running campaigns, payments and your account. Search, or pick a topic. A person replies within a working day if the answer is not here.",

  hero: {
    eyebrow: "Help centre",
    title: "Ask it the way you would ask us",
    accent: "ask us",
    intro:
      "Type a few words. The list below narrows as you type. If nothing fits, the contact box at the bottom reaches a person, not a bot.",
    searchLabel: "Search the help centre",
    searchPlaceholder: "e.g. invoice, cancel, verify my number",
    results: (n: number) => (n === 1 ? "1 answer" : `${n} answers`),
    noResults: "Nothing matches those words. Try one word, or write to us below.",
    clear: "Clear",
  },

  topicsLabel: "Topics",
  allTopics: "Everything",

  topics: [
    {
      id: "start",
      title: "Getting started",
      blurb: "Accounts, roles and the first week.",
      items: [
        {
          q: "Do I need to pay to look around?",
          a: "No. Searching creators, reading their work and posting a job is free. A business pays only when it hires someone, and a creator pays nothing to have a portfolio link.",
        },
        {
          q: "I run a business and also make content. Which account do I pick?",
          a: "One account can hold both roles. Sign up with the one you will use first; you can add the other from your account settings and switch between them at the top of the app.",
        },
        {
          q: "How do I sign in without a password?",
          a: "With your mobile number. We send a six-digit code by SMS; enter it and you are in. There is no password to forget. If a code does not arrive within a minute, request another; three wrong codes lock the number for a short while.",
        },
        {
          q: "What happens on the first call after I sign up?",
          a: "Someone from the team walks through your Google profile, Instagram and WhatsApp as a customer sees them, and says what they would do first. It takes about twenty minutes. You can book it from the demo page at any time.",
        },
        {
          q: "Which cities do you cover?",
          a: "Creators are spread across India and are filtered by city, niche and language. The managed features, such as WhatsApp, posts, ads and the Google profile, work anywhere in India because they run on your own accounts.",
        },
      ],
    },
    {
      id: "business",
      title: "Hiring creators",
      blurb: "Briefs, offers, deliveries and reviews.",
      items: [
        {
          q: "How do I know a creator's numbers are real?",
          a: "Their profile shows samples they uploaded themselves and reviews written by other businesses after a completed contract. We mark a profile verified only after checking the connected accounts. Look at the samples first; followers tell you less than the work does.",
        },
        {
          q: "What should a brief contain?",
          a: "What you sell, who you want to reach, what the creator should make (format, length, how many), when you need it, and what you can give them: products, a visit, a discount code. A short honest brief gets better replies than a long vague one.",
        },
        {
          q: "Can I shortlist people before deciding?",
          a: "Yes. Save creators to a shortlist from search or from their profile, compare them side by side, and send offers only to the ones you pick.",
        },
        {
          q: "The creator delivered something I did not ask for. What now?",
          a: "Request changes from the contract page with a note on what differs from the brief. Nothing is released to the creator until you approve. If you cannot agree, open a dispute from the same page and a person from the team reads both sides.",
        },
        {
          q: "Can I ask a creator to post from my account instead of theirs?",
          a: "Yes, write it in the brief. Many creators will record content for you to publish yourself; posting on their own channel is a separate ask and is usually priced separately.",
        },
      ],
    },
    {
      id: "creators",
      title: "For creators",
      blurb: "Portfolios, jobs and getting paid.",
      items: [
        {
          q: "How do I get found?",
          a: "Fill the portfolio completely: city, languages, niches, rates and at least six samples that show the kind of work you want more of. Complete profiles appear in more searches, and businesses mostly pick from the first screen.",
        },
        {
          q: "Where do I see open jobs?",
          a: "On the jobs board, with filters for city, niche and budget. You can save a job and apply with a short note. A business may also invite you directly from your profile.",
        },
        {
          q: "When do I get paid?",
          a: "The business pays into escrow when the offer is accepted. Once you deliver and they approve, the payout is released to the bank account in your payout details. The platform's deductions are listed on each payout and explained on the pricing page.",
        },
        {
          q: "What if the business never approves?",
          a: "A delivery that gets no response is approved automatically after the review window shown on the contract page. If the business requests changes, the clock restarts after you redeliver.",
        },
        {
          q: "Can I turn a review into a feature on the public site?",
          a: "Only if you choose to. A five-star review with text can be marked as featured from your reviews page; we never show it without that consent.",
        },
      ],
    },
    {
      id: "payments",
      title: "Payments and invoices",
      blurb: "Escrow, UPI, GST and refunds.",
      items: [
        {
          q: "How does escrow work?",
          a: "The business pays the agreed amount plus the platform fee by UPI when an offer is accepted. The money sits with the payment provider, not with either party, and moves to the creator only when the business approves the delivery or the review window ends.",
        },
        {
          q: "Do I get a GST invoice?",
          a: "Yes. Every payment produces a GST-compliant invoice you can download from the contract page or the payments section of your dashboard.",
        },
        {
          q: "What if a contract is cancelled?",
          a: "If it is cancelled before any delivery, the escrowed amount is refunded to the business by the same route it was paid. After a delivery, a cancellation goes through a dispute so a person can look at what was done.",
        },
        {
          q: "Can I pay outside the platform to save the fee?",
          a: "You can hire however you like, but off-platform payments are not covered by escrow, invoices or disputes, and we cannot help if something goes wrong. The fee is what pays for those.",
        },
        {
          q: "Where are the current rates?",
          a: "On the pricing page, always. We do not repeat them here so there is one place that is right.",
        },
      ],
    },
    {
      id: "account",
      title: "Account and safety",
      blurb: "Numbers, notifications, deleting your data.",
      items: [
        {
          q: "How do I change my mobile number or email?",
          a: "From account settings. A new number or email is confirmed with a code before the old one is replaced, so nobody can move your account by guessing.",
        },
        {
          q: "Which messages do you send, and can I turn them off?",
          a: "Codes to sign in, and notifications about offers, deliveries, payments and messages. Marketing is off by default. Each notification type can be switched off in settings except the ones about money moving.",
        },
        {
          q: "Can I see who viewed my profile?",
          a: "You see counts by day, not names. We store a one-way hash of the visitor, never their raw address, so there is nothing to show.",
        },
        {
          q: "How do I delete my account?",
          a: "From account settings. Open contracts must finish or be cancelled first; after that the deletion is scheduled, and you can cancel it during the grace period shown on the screen. Invoices are kept as the law requires.",
        },
        {
          q: "I think someone is impersonating my business.",
          a: "Write to us from the contact box below with the profile link. We check ownership through the Google profile or the registered number and act the same day.",
        },
      ],
    },
  ],

  contact: {
    eyebrow: "Still stuck?",
    title: "Write to a person",
    accent: "a person",
    body: "Reply within one working day, in English or Hindi. For anything about money, include the contract id from the contract page.",
    whatsapp: "Message on WhatsApp",
    demo: "Book a call instead",
    hours: "Mon–Sat, 10am–7pm IST",
    whatsappMessage: "Hi Aurevia, I have a question that the help centre did not answer.",
  },
} as const;

export type HelpTopic = (typeof helpCopy.topics)[number];
export type HelpTopicId = HelpTopic["id"];
