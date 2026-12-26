/**
 * Every user-facing string on `/features/reports`. English for now; Hindi later.
 *
 * A reporting page is the easiest place in this product to lie, so the copy keeps
 * two rules: every number names the account it came from, and the bad months are
 * written in the same size type as the good ones. The sample figures below belong
 * to a clinic that does not exist, and the page says so where a reader can see it.
 */
export const reportsCopy = {
  metaTitle: "One monthly report for every channel · Aurevia",
  metaDescription:
    "No more five dashboards and a login you lost. One monthly report that says what went out, what came back and what we changed — with every number traceable to an account that stays in your name.",

  hero: {
    eyebrow: "Reports",
    title: "At the end of the month, you get one page",
    accent: "one page",
    intro:
      "Not five dashboards and a password you have lost. One report that says what went out, what came back, and what we changed — with every line traceable to an account you own.",
    primary: "Start free",
    secondary: "See what is in it",
    assurances: ["Every number traceable", "Bad months reported too", "Export whenever you want"],
  },

  sheet: {
    label: "An example of the monthly report, not a real client's",
    sampleBadge: "Sample",
    business: "Gupta Dental",
    place: "Rohini, Delhi",
    period: "October",
    headline: "What the month did",
    rows: [
      { label: "Enquiries", value: "38", change: "9 more than September", tone: "good" },
      { label: "Ad spend", value: "₹18,400", change: "Same budget as September", tone: "flat" },
      { label: "Cost per enquiry", value: "₹484", change: "₹61 cheaper", tone: "good" },
      { label: "Calls from Google", value: "112", change: "21 more", tone: "good" },
      {
        label: "Instagram reach",
        value: "Down 14%",
        change: "Fewer posts, festival week",
        tone: "bad",
      },
    ],
    chartLabel: "Enquiries, week by week",
    chart: [
      { week: "W1", value: 7 },
      { week: "W2", value: 11 },
      { week: "W3", value: 8 },
      { week: "W4", value: 12 },
    ],
    footnote:
      "Made-up numbers for a made-up clinic. Yours will look nothing like these — which is rather the point of measuring them.",
  },

  anatomy: {
    eyebrow: "What is in it",
    title: "Five things, and one of them is the bad news",
    accent: "the bad news",
    subtitle:
      "The report is short on purpose. If it takes longer than a cup of chai to read, nobody reads it, and then nobody can tell whether we are earning our keep.",
    items: [
      {
        title: "What went out",
        text: "Every rupee of ad spend, split by platform, and what it was spent on. Not one total — a list you can argue with.",
      },
      {
        title: "What came back",
        text: "Enquiries, calls, direction requests and WhatsApp messages, counted as things that happened rather than as people who scrolled past.",
      },
      {
        title: "Where it came from",
        text: "Which post, which ad, which search. The ones that brought nothing are listed too, by name, in the same table.",
      },
      {
        title: "What we changed",
        text: "The ads we stopped, the page we rewrote, the review we answered, the photo set we replaced. With dates against each one.",
      },
      {
        title: "What did not work",
        text: "Its own section, same type size as the rest. A month with nothing in this section is a month we were not paying attention.",
      },
    ],
    photo: {
      alt: "A business owner at her desk reading a single printed page",
      caption: "One page, read in the time it takes to finish a coffee.",
    },
  },

  sources: {
    eyebrow: "Where the numbers come from",
    title: "Every line has an address you can open",
    accent: "an address you can open",
    subtitle:
      "Nothing in the report is a number only we can see. Each one is read out of an account that is in your name, and you can go and check it while we are on the call.",
    channelLabel: "Channel",
    countLabel: "What we count",
    whereLabel: "Where you can check it yourself",
    rows: [
      {
        channel: "WhatsApp",
        counts: "Conversations started, replies, opt-outs",
        where: "Your own WhatsApp Business account",
      },
      {
        channel: "Social posts",
        counts: "Posts published, saves, shares, profile visits",
        where: "Instagram and Facebook insights",
      },
      {
        channel: "Meta ads",
        counts: "Spend, reach, clicks, enquiries",
        where: "Your own Meta Ads Manager",
      },
      {
        channel: "Google ads",
        counts: "Spend, clicks, calls, form fills",
        where: "Your own Google Ads account",
      },
      {
        channel: "Google profile",
        counts: "Calls, direction requests, website taps, reviews",
        where: "Google Business Profile insights",
      },
      {
        channel: "Creators",
        counts: "Posts delivered, reach, enquiries credited to each one",
        where: "The creator's own insights, sent as screenshots",
      },
    ],
    note: "If a line in the report does not match what you see in your account, tell us. We will fix the report, not the account.",
  },

  cadence: {
    eyebrow: "When you hear from us",
    title: "A month is too long to wait for bad news",
    accent: "too long to wait",
    subtitle:
      "The report closes the month. It is not the first time you hear that something is wrong.",
    items: [
      {
        when: "Every Monday",
        title: "A short note on WhatsApp",
        text: "What went out last week, what is going out this week. Three lines, not a deck.",
      },
      {
        when: "The day it happens",
        title: "When something stops working",
        text: "An ad that stopped bringing enquiries, a profile suspended, a post that went wrong. You hear it the day we see it, not in the report four weeks later.",
      },
      {
        when: "First week of the month",
        title: "The report itself",
        text: "The month that just ended, as one page you can read on a phone, with the longer tables underneath it.",
      },
      {
        when: "Whenever you want it",
        title: "Fifteen minutes on a call",
        text: "Most months you will not need it. The month you do need it is exactly the month it matters.",
      },
    ],
    note: "Nothing in the report is written to make us look good. The point of it is that you can tell when we are not worth paying.",
  },

  ownership: {
    title: "The numbers are yours before they are ours",
    items: [
      {
        title: "Read from your own accounts",
        text: "Ads, profile and pages all stay in your name.",
      },
      {
        title: "Exportable any time",
        text: "Every report as a PDF, every table as a spreadsheet.",
      },
      {
        title: "Nothing leaves with us",
        text: "Stop working with us and the whole history is still sitting in your accounts.",
      },
    ],
  },

  faq: {
    eyebrow: "Questions",
    title: "What owners ask about reporting",
    accent: "about reporting",
    subtitle: "Including the one nobody asks out loud.",
    items: [
      {
        q: "How do we know you are not just picking the good numbers?",
        a: "Because every line names the account it was read from, and that account is in your name. Open Meta Ads Manager or your Google profile while we are on the call and the figures should match. If they do not, that is our mistake to fix.",
      },
      {
        q: "Can we have a live dashboard instead?",
        a: "You get both — a link that is current whenever you open it, and the written report once a month. The written one matters more. A dashboard tells you what happened; the report tells you what we made of it and what we did about it.",
      },
      {
        q: "What happens in a bad month?",
        a: "The report says so, in the same type size as a good month, in a section of its own. Then it says what we think went wrong and what we are changing. A reporting habit that only survives good months is not worth having.",
      },
      {
        q: "Do you count followers and likes?",
        a: "They are listed, but they do not lead the report. The lines that lead it are enquiries, calls, messages and direction requests — the ones that can turn into somebody walking in.",
      },
      {
        q: "Can we get it in Hindi?",
        a: "Yes. Say so at the start and both the weekly WhatsApp note and the monthly report come in Hindi.",
      },
      {
        q: "Who else can see our report?",
        a: "Only the people you add to the account. We do not use your figures as a case study, put your name in a pitch or show your numbers to another business without asking you first.",
      },
    ],
  },
} as const;
