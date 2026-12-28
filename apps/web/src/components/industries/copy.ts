import type { IndustrySlug } from "./industries";

/**
 * Every user-facing string on `/industries` and the six pages under it.
 *
 * Each page describes the same service — WhatsApp from the shop's own number,
 * posts, ads, the Google profile and the monthly report — through one trade's
 * week. Two rules hold throughout: no result promises, and every number in a
 * drawn example is announced as invented.
 */

export interface IndustryMoment {
  day: string;
  time: string;
  what: string;
  channel: string;
}

export interface IndustryPlay {
  channel: string;
  title: string;
  body: string;
  sample: string;
}

export interface IndustryStage {
  label: string;
  detail: string;
}

export interface IndustryCopy {
  name: string;
  short: string;
  metaTitle: string;
  metaDescription: string;
  serviceType: string;
  hero: {
    eyebrow: string;
    title: string;
    accent: string;
    intro: string;
    primary: string;
    secondary: string;
    assurances: readonly string[];
  };
  /** Accessible name of the 3D object in the hero. */
  sceneLabel: string;
  /** The photograph under the hero. Left out until the trade has one. */
  photo?: { alt: string; caption: string };
  week: {
    eyebrow: string;
    title: string;
    accent: string;
    subtitle: string;
    moments: readonly IndustryMoment[];
  };
  plays: {
    eyebrow: string;
    title: string;
    accent: string;
    subtitle: string;
    items: readonly IndustryPlay[];
  };
  rhythm: {
    kind: "calendar" | "flow" | "journey";
    eyebrow: string;
    title: string;
    accent: string;
    subtitle: string;
    stages: readonly IndustryStage[];
    note: string;
  };
  honesty: {
    title: string;
    items: readonly string[];
  };
  faq: {
    eyebrow: string;
    title: string;
    accent: string;
    items: readonly { q: string; a: string }[];
  };
}

export const industriesCopy = {
  /** Used by every industry page. */
  shared: {
    sampleBadge: "Sample",
    artefactNote: "A drawn example with made-up names and numbers, not a client's.",
    weekDayLabel: "Day",
    channelLabel: "Channel",
    othersEyebrow: "Other trades",
    othersTitle: "Not your line of work?",
    othersAccent: "your line",
    othersSubtitle: "Each page is written for one kind of shop. Pick yours.",
    othersAll: "All industries",
    featuresLabel: "The tools behind this page",
    indexSceneLabel: "Six coloured shapes, one per industry, turning in a ring",
    timeLabel: "Time",
    whatLabel: "What goes out",
    openSlot: "Open",
    menuHeading: "What we run, as a menu",
    boardHeading: "This week's board",
    timetableDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    features: [
      { label: "WhatsApp", href: "/features/whatsapp" },
      { label: "Social posts", href: "/features/social" },
      { label: "Meta & Google ads", href: "/features/ads" },
      { label: "Google profile", href: "/features/seo" },
      { label: "Monthly report", href: "/features/reports" },
    ],
  },

  /** `/industries` */
  index: {
    metaTitle: "Marketing by industry · Aurevia",
    photo: {
      alt: "Overhead view of a wooden counter: a steel thali, hairdressing scissors and a comb, a ribboned gift box, a stethoscope, a dumbbell and a stack of notebooks around one phone with an empty chat open",
      caption:
        "Six trades, one phone. The message each one needs to send is different; the number it goes from is always yours.",
    },
    metaDescription:
      "How Aurevia runs WhatsApp, posts, ads and the Google profile for restaurants, salons, retail shops, clinics, gyms and coaching centres. One page per trade, written around its own week.",
    hero: {
      eyebrow: "Industries",
      title: "Every shop has a different Tuesday",
      accent: "different Tuesday",
      intro:
        "A restaurant needs tables filled by 8 pm. A clinic needs tomorrow's patients to turn up. A gym needs March renewals before March. The tools are the same; the week is not. These pages are written around yours.",
      primary: "Start free",
      secondary: "Pick an industry",
    },
    gridLabel: "Industry pages",
    open: "Open the page",
    notListed: {
      title: "Not on the list?",
      body: "These six are the trades we see most. Everything on these pages — the WhatsApp number, the posts, the ads, the Google profile, the monthly report — works the same way for a bakery, a tuition centre or a pet store. Start free and tell us what you run.",
      cta: "Start free",
    },
    whyEyebrow: "Why one page per trade",
    whyTitle: "Because the calendar is the strategy",
    whyAccent: "the calendar",
    why: [
      {
        title: "The moments differ",
        body: "A salon's busiest message is a Friday reminder. A retail shop's is the week before Diwali. We plan around the moments your customers already have.",
      },
      {
        title: "The proof differs",
        body: "Restaurants live on reviews; clinics on turning up; gyms on renewals. The monthly report leads with the number your trade actually runs on.",
      },
      {
        title: "The tone differs",
        body: "A parent update does not sound like a festive sale. Every message is written for who reads it, and you approve it before it goes.",
      },
    ],
  },

  industries: {
    restaurants: {
      name: "Restaurants",
      short: "Fill tables with WhatsApp offers and reviews",
      metaTitle: "Marketing for restaurants and cafés · Aurevia",
      metaDescription:
        "Fill tables on quiet nights. WhatsApp offers from your own number, table bookings answered, reviews replied to, and the month's numbers on one page. Built around a restaurant's week.",
      serviceType: "Restaurant marketing",
      hero: {
        eyebrow: "Restaurants & cafés",
        title: "It is 6 pm on a Tuesday and half the tables are empty",
        accent: "half the tables",
        intro:
          "The people who would fill them live within two kilometres and already have your number saved. We send tonight's offer from it, answer the replies, and make sure the reviews that follow get answered too.",
        primary: "Start free",
        secondary: "See a restaurant's week",
        assurances: [
          "Your own WhatsApp number",
          "Every offer approved by you",
          "Real reviews only",
        ],
      },
      sceneLabel: "A slowly turning thali: a steel plate with four small bowls",
      photo: {
        alt: "A family restaurant on a weekday evening, half the tables empty, the owner reading his phone at the counter while a waiter folds napkins",
        caption:
          "Six on a Tuesday. The people who would fill these tables already have this number saved.",
      },
      week: {
        eyebrow: "A restaurant's week",
        title: "Quiet nights are predictable. So is the fix.",
        accent: "predictable",
        subtitle:
          "The same seven days, every week. Here is where each message goes and which channel carries it.",
        moments: [
          {
            day: "Mon",
            time: "11:30 am",
            what: "Weekend reviews answered, by name",
            channel: "Google profile",
          },
          {
            day: "Tue",
            time: "4:00 pm",
            what: "Tonight's offer to the regulars list",
            channel: "WhatsApp",
          },
          {
            day: "Thu",
            time: "12:00 pm",
            what: "Chef's special reel goes up",
            channel: "Instagram",
          },
          {
            day: "Fri",
            time: "10:00 am",
            what: "Weekend table bookings confirmed",
            channel: "WhatsApp",
          },
          {
            day: "Sat",
            time: "7:00 pm",
            what: "Dinner-time ad to people within 3 km",
            channel: "Meta ads",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four things a restaurant needs sent, not posted",
        accent: "sent, not posted",
        subtitle: "Each one goes from your number, in your name, after you have seen it.",
        items: [
          {
            channel: "WhatsApp",
            title: "The quiet-night offer",
            body: "A short message to customers who have eaten with you before, sent the afternoon it matters.",
            sample: "Tuesday thali at ₹199 till 9 pm tonight. Reply TABLE and we hold one for you.",
          },
          {
            channel: "WhatsApp",
            title: "Bookings, answered in minutes",
            body: '"Table for four at eight?" gets a reply while they are still deciding where to go.',
            sample: "Done — table for 4 at 8:00 pm under Priya. See you tonight.",
          },
          {
            channel: "Google profile",
            title: "Every review replied to",
            body: "Thanks for the good ones, a real answer for the bad ones, within a day.",
            sample: "Sorry the dal was cold on Saturday, Rahul. Next one is on us — ask for Sunil.",
          },
          {
            channel: "Instagram",
            title: "Food that looks like your food",
            body: "Two posts a week shot in your kitchen, not stock photos of someone else's biryani.",
            sample: "Thursday: the mutton rogan josh, 40 seconds, no music over the sizzle.",
          },
        ],
      },
      rhythm: {
        kind: "calendar",
        eyebrow: "The year",
        title: "Four seasons a restaurant actually has",
        accent: "actually has",
        subtitle: "We plan the offers and the ads around these, two weeks ahead each time.",
        stages: [
          { label: "Jan – Feb", detail: "Winter specials and Valentine's bookings" },
          { label: "Mar – Jun", detail: "Summer menu, late evenings, IPL screenings" },
          { label: "Jul – Sep", detail: "Monsoon comfort food and weekday offers" },
          { label: "Oct – Dec", detail: "Festive parties, year-end tables, office bookings" },
        ],
        note: "Your own calendar — a new menu, a second branch — goes in first.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never write, buy or incentivise a review.",
          "We never message someone who has not shared their number with you.",
          "We never promise a full house. We show you what filled tables last month.",
        ],
      },
      faq: {
        eyebrow: "Questions restaurants ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "Do you use our WhatsApp number or yours?",
            a: "Yours. Customers see the number they already have saved. We write and send from it; you approve every broadcast before it goes.",
          },
          {
            q: "Who answers when a customer replies at 9 pm?",
            a: "During your service hours, your counter can. Outside them we reply within the window we agree, and bookings get confirmed the same evening.",
          },
          {
            q: "Can you get us more five-star reviews?",
            a: "We can make it easy for happy customers to leave one and make sure every review gets a reply. We cannot and will not write them or pay for them.",
          },
          {
            q: "We have two branches. Is that two accounts?",
            a: "One account, two locations. Each branch gets its own Google profile, its own offers and its own line in the monthly report.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report lists bookings that came through WhatsApp, calls from Google, and the cost of each enquiry from ads. If a month was bad, that line is on the page too.",
          },
        ],
      },
    },

    salons: {
      name: "Salons",
      short: "Bookings, reminders and before/after posts",
      metaTitle: "Marketing for salons and parlours · Aurevia",
      metaDescription:
        "Fewer no-shows, fuller Saturdays. Appointment reminders and bookings on your own WhatsApp number, before-and-after posts your clients let you share, and reviews answered. Built around a salon's week.",
      serviceType: "Salon marketing",
      hero: {
        eyebrow: "Salons & parlours",
        title: "Saturday is full. Wednesday is the problem.",
        accent: "Wednesday",
        intro:
          "Your clients come back every four to six weeks. A reminder on your own number brings them in on the quiet day, confirms the slot, and asks for the photo you can post afterwards.",
        primary: "Start free",
        secondary: "See a salon's week",
        assurances: [
          "Your own number, your name",
          "Photos only with consent",
          "No fake reviews, ever",
        ],
      },
      sceneLabel: "A vanity mirror ringed with warm bulbs, slowly turning",
      photo: {
        alt: "A neighbourhood salon mid-morning: the owner writing in a paper appointment diary at reception, one client under a blow-dry, two chairs empty",
        caption: "The diary knows who is due back in six weeks. Nobody has time to ring them.",
      },
      week: {
        eyebrow: "A salon's week",
        title: "The appointment book fills itself when the reminders go out",
        accent: "fills itself",
        subtitle: "Seven days of a salon, and the message that belongs to each.",
        moments: [
          {
            day: "Mon",
            time: "10:00 am",
            what: '"It\'s been 5 weeks" reminders to due clients',
            channel: "WhatsApp",
          },
          {
            day: "Tue",
            time: "6:00 pm",
            what: "Before-and-after post, with the client's okay",
            channel: "Instagram",
          },
          {
            day: "Wed",
            time: "9:00 am",
            what: "Midweek slot offer to people nearby",
            channel: "Meta ads",
          },
          {
            day: "Fri",
            time: "7:00 pm",
            what: "Tomorrow's appointments confirmed",
            channel: "WhatsApp",
          },
          {
            day: "Sun",
            time: "8:00 pm",
            what: "Weekend reviews replied to",
            channel: "Google profile",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four messages a salon sends every week",
        accent: "every week",
        subtitle: "Short, personal, from the number your clients already trust.",
        items: [
          {
            channel: "WhatsApp",
            title: "The day-before confirmation",
            body: "One message the evening before. The no-shows drop because the slot is now a promise.",
            sample:
              "Hi Neha, your haircut with Simran is tomorrow at 11:30. Reply YES to confirm or NEW to move it.",
          },
          {
            channel: "WhatsApp",
            title: 'The "you\'re due" nudge',
            body: "Five weeks after a colour, a gentle reminder with two open slots this week.",
            sample: "Roots due? We have Wednesday 2 pm and Thursday 5 pm open. Want one?",
          },
          {
            channel: "Instagram",
            title: "Before and after, done properly",
            body: "Same light, same angle, same chair. Posted only after the client says yes on WhatsApp.",
            sample: "Balayage on dark hair, 3 hours, by Simran. Shared with Neha's permission.",
          },
          {
            channel: "Google profile",
            title: "Reviews that mention the stylist",
            body: "We reply to every review and make it easy to leave one at the billing counter.",
            sample: "Thank you, Aisha — Simran will be thrilled you mentioned her.",
          },
        ],
      },
      rhythm: {
        kind: "flow",
        eyebrow: "One appointment",
        title: "Five messages around a single visit",
        accent: "a single visit",
        subtitle:
          "The whole loop runs on your number. You see each message before it is first used.",
        stages: [
          { label: "Booked", detail: "Slot confirmed with stylist and time" },
          { label: "Day before", detail: "Confirm or move, one tap" },
          { label: "After", detail: "Thank you and a photo request" },
          { label: "Review", detail: "A link to your Google profile" },
          { label: "Five weeks on", detail: '"You\'re due" with open slots' },
        ],
        note: "No message is automated from a bot. Each is a template you approved, sent at the right time.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never post a client's photo without a yes from them in writing.",
          "We never write or buy reviews.",
          "We never message a number that did not come from your own book.",
        ],
      },
      faq: {
        eyebrow: "Questions salons ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "Our clients book on the phone. Does this change that?",
            a: "No. Bookings can still come in by call. We confirm them on WhatsApp the day before, which is where the no-shows are saved.",
          },
          {
            q: "Can you take bookings for us?",
            a: "We can answer booking messages during the hours we agree and write them into whatever book you keep. The stylist allocation stays with you.",
          },
          {
            q: "What about clients who do not want to be photographed?",
            a: "They are never asked twice. The photo request is one message after the visit; silence or no means no post.",
          },
          {
            q: "How many messages will a client get?",
            a: "At most one around each visit and one when they are due. Nobody gets a weekly broadcast unless they opted into offers.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report shows confirmed appointments, no-show rate, new clients from Google and ads, and which posts people actually saved.",
          },
        ],
      },
    },

    retail: {
      name: "Retail",
      short: "Festive sales, catalogues and more walk-ins",
      metaTitle: "Marketing for retail shops · Aurevia",
      metaDescription:
        "Catalogues on WhatsApp, festive sales planned weeks ahead, local ads that bring walk-ins, and a Google profile that is actually right. Built around a shop's calendar.",
      serviceType: "Retail marketing",
      hero: {
        eyebrow: "Retail & boutiques",
        title: "Diwali is in six weeks. Your customers should hear it from you first.",
        accent: "from you first",
        intro:
          "A shop's year is a run of festivals, launches and clearance weeks. We plan them ahead, put the catalogue on WhatsApp, run the local ad the week it matters, and keep the Google listing right so the walk-in finds the door.",
        primary: "Start free",
        secondary: "See the shop calendar",
        assurances: [
          "Your number, your catalogue",
          "Every sale approved by you",
          "Prices never changed without you",
        ],
      },
      sceneLabel: "A stack of three gift boxes tied with ribbon, slowly turning",
      photo: {
        alt: "A garment and gift shop stacked high with festive stock, the owner on a stool typing a WhatsApp message while a customer browses behind him",
        caption:
          "Festive stock in, and one person typing the same message to two hundred regulars.",
      },
      week: {
        eyebrow: "A sale week",
        title: "The week before a festival, hour by hour",
        accent: "hour by hour",
        subtitle: "Festive weeks are won in the seven days before. Here is how one runs.",
        moments: [
          {
            day: "Mon",
            time: "10:00 am",
            what: "Festive catalogue to the customer list",
            channel: "WhatsApp",
          },
          {
            day: "Tue",
            time: "11:00 am",
            what: "Shop-window reel: the new arrivals",
            channel: "Instagram",
          },
          {
            day: "Wed",
            time: "9:00 am",
            what: '"Open till 10 pm this week" on the listing',
            channel: "Google profile",
          },
          {
            day: "Thu",
            time: "6:00 pm",
            what: "Local ad to shoppers within 5 km",
            channel: "Meta ads",
          },
          {
            day: "Sat",
            time: "12:00 pm",
            what: "Last-two-days reminder, with the bestsellers",
            channel: "WhatsApp",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four things that bring people through the door",
        accent: "through the door",
        subtitle: "A shop sells in person. Everything we send is built to end in a visit.",
        items: [
          {
            channel: "WhatsApp",
            title: "The catalogue, not a link",
            body: "Twelve products with prices as images in the chat, so they can forward it to a sister.",
            sample:
              "New Diwali collection — 12 pieces, ₹1,200 to ₹4,800. Reply with a number to hold one.",
          },
          {
            channel: "Meta ads",
            title: "The five-kilometre ad",
            body: "Shown to people who can actually walk in, the week of the sale, with the address on it.",
            sample:
              "Festive sale, Lajpat Nagar, this week only. Open till 10 pm. Tap for directions.",
          },
          {
            channel: "Google profile",
            title: "Hours that are right",
            body: "Festive hours, the correct phone number, photos of this season's stock. Fixed before the week starts.",
            sample: "Special hours added: 28 Oct – 2 Nov, 10 am – 10 pm.",
          },
          {
            channel: "Instagram",
            title: "The shop, as it looks today",
            body: "Window, rails and counter, shot in your light. Posted the day the stock arrives.",
            sample:
              "Saturday: the new silk range on the front rail, 30 seconds, prices in the caption.",
          },
        ],
      },
      rhythm: {
        kind: "calendar",
        eyebrow: "The shop calendar",
        title: "Six weeks a retail shop cannot miss",
        accent: "cannot miss",
        subtitle: "Planned two weeks ahead, each with its own catalogue, ad and listing update.",
        stages: [
          { label: "Jan", detail: "Republic Day sale, winter clearance" },
          { label: "Mar – Apr", detail: "Holi, end-of-season, new summer stock" },
          { label: "Aug", detail: "Raksha Bandhan and Independence Day" },
          { label: "Sep – Oct", detail: "Navratri, Dussehra, Diwali" },
          { label: "Nov", detail: "Wedding season" },
          { label: "Dec", detail: "Christmas, year-end clearance" },
        ],
        note: "Regional festivals and your own anniversary sale go in too.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never change a price or a discount without you writing it down first.",
          "We never buy follower numbers or reviews.",
          "We never promise footfall. We report walk-ins that mentioned the message.",
        ],
      },
      faq: {
        eyebrow: "Questions shop owners ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "We do not sell online. Is this still for us?",
            a: "Especially for you. Everything here is built to bring a person to the counter, not to a checkout page.",
          },
          {
            q: "Where does the customer list come from?",
            a: "From your billing counter: the numbers customers gave you. We help you ask for consent at the till; we never buy or import lists.",
          },
          {
            q: "How often will customers hear from us?",
            a: "Around each sale week and when new stock lands — typically two to four messages a month. Anyone can reply STOP and we honour it the same day.",
          },
          {
            q: "Can you photograph the stock?",
            a: "Yes. A creator from the directory shoots in your shop, in your light, and you own every file.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report shows catalogue replies, ad cost per enquiry, calls and direction requests from Google, and which products people asked about most.",
          },
        ],
      },
    },

    clinics: {
      name: "Clinics",
      short: "Appointment reminders and Google reviews",
      metaTitle: "Marketing for clinics and doctors · Aurevia",
      metaDescription:
        "Patients who turn up, a Google profile that is correct, and reviews answered with care. Appointment reminders on your own WhatsApp number, follow-ups that respect privacy, and the month's numbers on one page.",
      serviceType: "Clinic marketing",
      hero: {
        eyebrow: "Clinics & doctors",
        title: "Tomorrow has eleven appointments. Three of them will not come.",
        accent: "will not come",
        intro:
          "Not because they changed their mind. Because nobody reminded them. One message from the clinic's own number the evening before, a correct listing on Google, and a reply to every review — that is most of what a clinic's marketing needs to be.",
        primary: "Start free",
        secondary: "See how a visit runs",
        assurances: [
          "Your number, your clinic's name",
          "No medical detail in any message",
          "No fake reviews, ever",
        ],
      },
      sceneLabel: "A two-tone capsule beside a rounded medical cross, slowly turning",
      photo: {
        alt: "A small clinic's reception: the receptionist in a teal uniform smiling as she hands an appointment slip to a mother holding her toddler, framed certificates and a plant behind",
        caption:
          "Tomorrow's 10:40 is already booked. The reminder that makes it arrive on time is one message.",
      },
      week: {
        eyebrow: "A clinic's week",
        title: "Most of the work is making tomorrow arrive on time",
        accent: "arrive on time",
        subtitle: "Where each message goes across the week, and what carries it.",
        moments: [
          {
            day: "Mon",
            time: "9:00 am",
            what: "Listing hours and doctor's days checked",
            channel: "Google profile",
          },
          {
            day: "Tue",
            time: "6:00 pm",
            what: "Tomorrow's appointments reminded",
            channel: "WhatsApp",
          },
          {
            day: "Wed",
            time: "11:00 am",
            what: "A short post: what the clinic treats, in plain words",
            channel: "Instagram",
          },
          {
            day: "Thu",
            time: "6:00 pm",
            what: "Reminders again, plus the day-after thank-you",
            channel: "WhatsApp",
          },
          {
            day: "Sat",
            time: "1:00 pm",
            what: "The week's reviews answered",
            channel: "Google profile",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four messages a clinic sends, none of them a sales pitch",
        accent: "none of them",
        subtitle:
          "Reminders, directions, follow-ups and reviews. Nothing that would embarrass a patient.",
        items: [
          {
            channel: "WhatsApp",
            title: "The evening-before reminder",
            body: "Time, doctor, and how to reach you. No diagnosis, no procedure, nothing private.",
            sample:
              "Reminder: your appointment with Dr. Mehta is tomorrow, 10:40 am. Reply R to reschedule.",
          },
          {
            channel: "WhatsApp",
            title: "The day-after follow-up",
            body: "A thank-you and one question: was everything okay? Problems come to you, not to Google.",
            sample:
              "Thank you for visiting yesterday. If anything was not right, reply here and we will call you.",
          },
          {
            channel: "Google profile",
            title: "Reviews answered with care",
            body: "Every review gets a reply that never confirms someone was a patient or what they came for.",
            sample: "Thank you for the kind words. We are glad the visit went well.",
          },
          {
            channel: "Google profile",
            title: "A listing that is simply correct",
            body: "Right hours, right doctors, right phone number, real photos of the waiting room and the door.",
            sample: "Updated: Dr. Mehta now consults Mon, Wed, Fri, 9 am – 1 pm.",
          },
        ],
      },
      rhythm: {
        kind: "flow",
        eyebrow: "One visit",
        title: "Four messages around a single appointment",
        accent: "a single appointment",
        subtitle: "Written once, approved by the clinic, sent at the right time from your number.",
        stages: [
          { label: "Booked", detail: "Confirmation with date, time and address" },
          { label: "Evening before", detail: "Reminder with a reschedule option" },
          { label: "Day after", detail: 'Thank-you and "was everything okay?"' },
          { label: "A week on", detail: "A Google review link, once, if they said yes" },
        ],
        note: "Follow-up intervals for check-ups come from the clinic, never from us.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never put a diagnosis, test or treatment in a message.",
          "We never reply to a review in a way that confirms someone was treated.",
          "We never write, buy or incentivise a review.",
        ],
      },
      faq: {
        eyebrow: "Questions clinics ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "Is it appropriate for a clinic to message patients on WhatsApp?",
            a: "Reminders, directions and follow-ups are appropriate when they contain nothing medical. That is the line we hold in every template, and you approve each one.",
          },
          {
            q: "Who sees the patient list?",
            a: "Nobody outside your clinic. Reminders go out from your number; we see names and times, never notes or records.",
          },
          {
            q: "Can you handle a negative review about a doctor?",
            a: "We reply calmly, take the conversation to a phone call, and never argue in public. We will not delete or bury it, and we will not post fake positives around it.",
          },
          {
            q: "We have several doctors with different days.",
            a: "Each doctor's days and hours go on the Google listing and into the reminder templates. When a schedule changes, tell us once.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report shows reminders sent, no-shows against the previous month, calls and direction requests from Google, and reviews received and replied to.",
          },
        ],
      },
    },

    gyms: {
      name: "Gyms",
      short: "Trial sign-ups, renewals and member chats",
      metaTitle: "Marketing for gyms and fitness studios · Aurevia",
      metaDescription:
        "Trials that convert and renewals that do not lapse. Trial passes and renewal reminders on your own WhatsApp number, transformation posts your members agree to, and local ads in January when it counts.",
      serviceType: "Gym and fitness marketing",
      hero: {
        eyebrow: "Gyms & studios",
        title: "Forty memberships expire this month. Who is reminding them?",
        accent: "Who is reminding them?",
        intro:
          "A gym's revenue is renewals, and renewals are a message sent ten days early. We send it from your number, book the free trials that walk in from ads, and post the progress your members are proud of — with their permission.",
        primary: "Start free",
        secondary: "See the member journey",
        assurances: [
          "Your number, your trainers' names",
          "Photos only with consent",
          "No fake transformations",
        ],
      },
      sceneLabel: "A dumbbell with four plates a side, slowly turning",
      photo: {
        alt: "An early-morning gym: a trainer crouched beside a member mid kettlebell squat, correcting her form, two others training in the sunlit background",
        caption:
          "The trial went well. Whether she signs up depends on what reaches her phone by evening.",
      },
      week: {
        eyebrow: "A gym's week",
        title: "Trials in, renewals kept, every single week",
        accent: "every single week",
        subtitle: "Where each message goes across seven days.",
        moments: [
          {
            day: "Mon",
            time: "8:00 am",
            what: "Renewal reminders to members expiring in 10 days",
            channel: "WhatsApp",
          },
          {
            day: "Tue",
            time: "7:00 pm",
            what: "Trial pass ad to people within 3 km",
            channel: "Meta ads",
          },
          {
            day: "Wed",
            time: "6:00 pm",
            what: "Trainer tip reel from the floor",
            channel: "Instagram",
          },
          {
            day: "Fri",
            time: "11:00 am",
            what: "Weekend trial slots confirmed",
            channel: "WhatsApp",
          },
          {
            day: "Sun",
            time: "9:00 am",
            what: "Member reviews replied to",
            channel: "Google profile",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four messages that keep the floor full",
        accent: "keep the floor full",
        subtitle: "Trials, renewals, check-ins and proof. From your number, approved by you.",
        items: [
          {
            channel: "WhatsApp",
            title: "The ten-day renewal",
            body: "Sent before the membership lapses, with the price they paid last time and one tap to continue.",
            sample:
              "Hi Arjun, your membership ends on the 24th. Renew for 3 months at ₹4,500 — reply YES and we will set it up.",
          },
          {
            channel: "WhatsApp",
            title: "The trial that becomes a visit",
            body: "Ad reply to booked slot in one conversation. A trainer's name makes it real.",
            sample: "Your free trial is booked: Saturday 7 am with Kiran. Bring water and a towel.",
          },
          {
            channel: "Instagram",
            title: "Progress, with permission",
            body: "Members who want to share their 12 weeks get a proper photo and a caption they approve.",
            sample: "Rohit, 12 weeks, 3 sessions a week. Shared with his permission.",
          },
          {
            channel: "Meta ads",
            title: "January, and the other eleven months",
            body: "The new-year ad is obvious. We also run the quieter ones: monsoon, exam season, post-Diwali.",
            sample: "Free 3-day pass, Sector 18. Morning and evening slots. Tap to book.",
          },
        ],
      },
      rhythm: {
        kind: "journey",
        eyebrow: "One member",
        title: "From an ad to a second year",
        accent: "a second year",
        subtitle:
          "Every stage is a message you approved, sent from your number at the right moment.",
        stages: [
          { label: "Sees the ad", detail: "Free trial, 3 km radius, trainer named" },
          { label: "Books the trial", detail: "Slot confirmed on WhatsApp" },
          { label: "Joins", detail: "Welcome message and the timetable" },
          { label: "Week 6 check-in", detail: '"How is it going?" from the trainer' },
          { label: "Day −10", detail: "Renewal reminder with last price" },
          { label: "Renews", detail: "Thank-you, and a review link once" },
        ],
        note: "Members who ask for no messages get none. The list is yours and stays yours.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never post a member's photo without written consent.",
          "We never invent transformations or results.",
          "We never promise sign-ups. We report trials booked and renewals kept.",
        ],
      },
      faq: {
        eyebrow: "Questions gym owners ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "We already send renewal reminders by hand.",
            a: "Then you know they work. We make sure none are missed, send them ten days early from your number, and track who renewed.",
          },
          {
            q: "Where do the trial bookings land?",
            a: "In a WhatsApp conversation on your number, and in a simple list your front desk can see each morning.",
          },
          {
            q: "Can you shoot inside the gym?",
            a: "Yes. A fitness creator from the directory shoots on your floor during a quiet hour. You own the files.",
          },
          {
            q: "Do you run ads all year?",
            a: "Only when there is a reason: new year, a new class, a quiet month. Every ad has a budget you set and a cost per enquiry in the report.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report shows trials booked, trials that joined, renewals kept against expiries, and which posts members actually shared.",
          },
        ],
      },
    },

    coaching: {
      name: "Coaching",
      short: "Admissions, demo classes and parent updates",
      metaTitle: "Marketing for coaching centres and tutors · Aurevia",
      metaDescription:
        "Admissions that come from demo classes, and parents who hear from you every week. Demo bookings and parent updates on your own WhatsApp number, result posts with consent, and ads in admission season.",
      serviceType: "Coaching centre marketing",
      hero: {
        eyebrow: "Coaching & tuition",
        title: "A parent decides in one demo class. Then they need to keep hearing from you.",
        accent: "keep hearing from you",
        intro:
          "Admission season is a sprint; the rest of the year is trust. We book the demos that come in from ads, send the weekly update parents actually read, and post the results your students agree to share.",
        primary: "Start free",
        secondary: "See the admission journey",
        assurances: [
          "Your number, your teachers' names",
          "Student results only with consent",
          "No invented ranks",
        ],
      },
      sceneLabel: "Three stacked books with a graduation cap on top, slowly turning",
      photo: {
        alt: "A coaching-centre classroom: a teacher at a whiteboard of maths diagrams, a dozen students in uniform with two hands raised, a ring light on a tripod by the window",
        caption:
          "Saturday's demo class is full. The parents who booked it heard from someone they already trusted.",
      },
      week: {
        eyebrow: "A centre's week",
        title: "Demos on the weekend, trust on the weekdays",
        accent: "trust",
        subtitle: "Where each message goes across the week, and what carries it.",
        moments: [
          {
            day: "Mon",
            time: "9:00 am",
            what: "Weekly update to parents: topics covered, test dates",
            channel: "WhatsApp",
          },
          {
            day: "Tue",
            time: "5:00 pm",
            what: "A 40-second explainer from the classroom",
            channel: "Instagram",
          },
          {
            day: "Thu",
            time: "7:00 pm",
            what: "Demo class ad to parents within 5 km",
            channel: "Meta ads",
          },
          {
            day: "Fri",
            time: "6:00 pm",
            what: "Saturday demo bookings confirmed",
            channel: "WhatsApp",
          },
          {
            day: "Sat",
            time: "2:00 pm",
            what: "Reviews from parents replied to",
            channel: "Google profile",
          },
        ],
      },
      plays: {
        eyebrow: "What we run",
        title: "Four messages between a centre and a family",
        accent: "a family",
        subtitle: "Demos, updates, results and reviews. From your number, approved by you.",
        items: [
          {
            channel: "WhatsApp",
            title: "The demo booking",
            body: "Ad reply to a confirmed seat, with the teacher's name and what the hour will cover.",
            sample:
              "Aarav's demo is booked: Saturday 11 am, Class 10 Maths with Verma sir. Bring a notebook.",
          },
          {
            channel: "WhatsApp",
            title: "The Monday parent update",
            body: "What was taught, what is due, when the next test is. Short enough to read at a bus stop.",
            sample:
              "This week: Trigonometry ch. 8 done. Test on Friday. Doubt session Wednesday 5 pm.",
          },
          {
            channel: "Instagram",
            title: "Results, with permission",
            body: "A student's score goes up only when the student and a parent say yes, in writing.",
            sample: "Ananya, 94 in Boards Maths. Shared with her family's permission.",
          },
          {
            channel: "Meta ads",
            title: "Admission season, planned early",
            body: "The ad runs the six weeks parents are choosing, to the radius they will actually travel.",
            sample:
              "Class 9–10 batches start 1 April. Free demo this Saturday, Rajouri Garden. Tap to book.",
          },
        ],
      },
      rhythm: {
        kind: "journey",
        eyebrow: "One admission",
        title: "From a demo seat to a parent who recommends you",
        accent: "recommends you",
        subtitle: "Each stage is one approved message, sent from your number when it is due.",
        stages: [
          { label: "Sees the ad", detail: "Demo class, batch, teacher named" },
          { label: "Books the demo", detail: "Seat confirmed on WhatsApp" },
          { label: "Enrols", detail: "Welcome, timetable and fee schedule" },
          { label: "Every Monday", detail: "The weekly update" },
          { label: "Results day", detail: "A thank-you and a review link, once" },
        ],
        note: "Fee reminders are sent only if you ask, and only in the words you approve.",
      },
      honesty: {
        title: "What we will not do",
        items: [
          "We never post a student's name, photo or score without written consent from a parent.",
          "We never invent ranks, selections or results.",
          "We never promise admissions. We report demos booked and enrolments that followed.",
        ],
      },
      faq: {
        eyebrow: "Questions centre owners ask",
        title: "Before you say yes",
        accent: "say yes",
        items: [
          {
            q: "Parents already have a WhatsApp group. Why this?",
            a: "Groups are noisy and nothing in them is tracked. A weekly update from the centre's number is read, searchable and the same for every parent.",
          },
          {
            q: "Can we message students directly?",
            a: "For minors, messages go to the parent's number only. That is a rule we do not bend.",
          },
          {
            q: "Who writes the weekly update?",
            a: "A teacher sends us three lines on Friday; we turn them into the Monday message and you approve it. Ten minutes a week.",
          },
          {
            q: "When should the admission ads start?",
            a: "Six to eight weeks before the batch. We plan it from your academic calendar, not from ours.",
          },
          {
            q: "How do we know it worked?",
            a: "The monthly report shows demos booked, demos that enrolled, parent update read rates, and the cost of each enquiry from ads.",
          },
        ],
      },
    },
  } satisfies Record<IndustrySlug, IndustryCopy>,
} as const;

export const SHARED = industriesCopy.shared;
export const INDEX = industriesCopy.index;
