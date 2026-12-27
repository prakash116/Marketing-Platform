/**
 * Every string on /case-studies. These are WORKED EXAMPLES: invented shops, invented
 * names, invented numbers, drawn to show how a campaign is run. Every page says so.
 */
export const CASE_SLUGS = ["sharma-sweets", "verma-family-salon", "anand-tutorials"] as const;
export type CaseSlug = (typeof CASE_SLUGS)[number];
export const isCaseSlug = (s: string): s is CaseSlug =>
  (CASE_SLUGS as readonly string[]).includes(s);

export const caseStudiesCopy = {
  shared: {
    exampleBadge: "Worked example",
    exampleNote:
      "A worked example, not a client. The shop, the people and every number are invented to show how we would run it.",
    sampleBadge: "Sample",
    readTime: (min: number) => `${min} min read`,
    sections: {
      shop: "The shop",
      brief: "The brief",
      plan: "The plan, week by week",
      artefacts: "What went out",
      watch: "What we would watch",
      honest: "What this example leaves out",
    },
    weekLabel: (n: number) => `Week ${n}`,
    nextLabel: "Another example",
    allLabel: "All examples",
    demoCta: "Talk through your own shop",
    demoHref: "/demo",
  },

  index: {
    metaTitle: "Worked examples: how a campaign runs for a local business · Aurevia",
    metaDescription:
      "Three drawn examples, with invented shops and numbers, that show week by week how we would run WhatsApp, posts, ads and the Google profile for a sweet shop, a salon and a coaching centre.",
    hero: {
      eyebrow: "Worked examples",
      title: "How a campaign actually runs, drawn out",
      accent: "drawn out",
      intro:
        "We are new, and we would rather show you an honest drawing than borrow someone else's numbers. Each example below is an invented shop, worked through week by week the way a real month goes. When we have client stories to tell, with their permission, they will replace these.",
    },
    gridLabel: "Examples",
    open: "Read the example",
  },

  studies: {
    "sharma-sweets": {
      name: "Sharma Sweets",
      trade: "Sweet shop",
      city: "Lucknow",
      season: "The four weeks before Diwali",
      channels: ["WhatsApp", "Posts", "Google profile"],
      metaTitle: "Worked example: a sweet shop's Diwali on WhatsApp · Aurevia",
      metaDescription:
        "An invented sweet shop, worked through the four weeks before Diwali: building an opted-in list, three broadcasts, a catalogue PDF and a Google profile kept current. Names and numbers are made up.",
      title: "A sweet shop's Diwali, four weeks out",
      accent: "four weeks out",
      lede: "Family shop, two counters, one WhatsApp number that the owner's son answers between deliveries. The festive month is where the year is made or not.",
      readMinutes: 6,
      shop: [
        "Forty years at the same corner. Regulars buy by the kilo; new customers come for gift boxes they saw on someone's table.",
        "Last Diwali the orders came by phone and were written in a diary. Three boxes went to the wrong address and one large corporate order was missed because the call came during the rush.",
        "There is a WhatsApp number, used only to send photos when someone asks. No list, no catalogue, no posts since August.",
      ],
      brief: [
        "Take party and gift-box orders without the phone ringing all day.",
        "Reach last year's customers before they decide where to buy.",
        "Look as busy and current on Google as the shop is in real life.",
      ],
      weeks: [
        {
          title: "Build the list the right way",
          items: [
            "A counter card and a QR code: 'Diwali menu on WhatsApp, reply YES'.",
            "The diary from last year typed up; each number messaged once asking to opt in, nothing sent to those who do not.",
            "Google profile: hours for the festive weeks, forty new photos, the menu as a post.",
          ],
        },
        {
          title: "The catalogue",
          items: [
            "A twelve-page PDF with box sizes, prices and a code for each.",
            "First broadcast to the opted-in list: the catalogue, one sentence, a name at the bottom.",
            "The chatbot answers 'price', 'delivery' and 'timing' so the son can keep delivering.",
          ],
        },
        {
          title: "Orders and reminders",
          items: [
            "Second broadcast: 'orders close on the 9th', with the three most-asked boxes.",
            "Every order gets a confirmation with a code and a delivery date.",
            "Three posts a week: the kitchen at 5 a.m., a box being packed, the queue.",
          ],
        },
        {
          title: "Delivery week",
          items: [
            "Day-before reminder to each order with the time window.",
            "Last broadcast on the morning the shop closes orders: 'walk in till 8'.",
            "After Diwali: a thank-you to everyone who ordered, and a quiet ask for a Google review.",
          ],
        },
      ],
      artefacts: [
        {
          kind: "whatsapp",
          label: "Second broadcast",
          body: "Namaste, Sharma Sweets here. Diwali orders close on the 9th. Most asked this week: Box 3 (kaju katli + besan laddoo, 1 kg), Box 7 (dry fruit assorted), Box 11 (sugar-free). Reply with a box code and how many. — Rohan",
        },
        {
          kind: "post",
          label: "Post, week 3",
          body: "5 a.m. The first batch of kaju katli, before the shop opens. Diwali orders on WhatsApp till the 9th.",
        },
        {
          kind: "reply",
          label: "Chatbot, 'delivery'",
          body: "We deliver within Lucknow on the 10th, 11th and 12th. Outside Lucknow we can courier dry sweets only. Reply ORDER to start, or HUMAN and Rohan will message you.",
        },
      ],
      watch: [
        { label: "Opted-in numbers", sample: "Diary 310 → opted in 184" },
        { label: "Replies to the catalogue broadcast", sample: "47 within a day" },
        { label: "Orders taken on WhatsApp vs phone", sample: "122 vs 38" },
        {
          label: "Google profile views, festive weeks",
          sample: "About double the quiet month before",
        },
        {
          label: "Wrong-address deliveries",
          sample: "None, because every order carried an address in writing",
        },
      ],
      honest: [
        "The numbers above are drawn to look plausible; they are not a forecast for any real shop.",
        "A shop with no last-year diary starts with a smaller list, and the first festive month is mostly about building it.",
        "WhatsApp's own rules on broadcast volume and quality apply; a number that gets reported slows down, whoever runs it.",
      ],
    },
    "verma-family-salon": {
      name: "Verma Family Salon",
      trade: "Salon",
      city: "Pune",
      season: "An ordinary quarter",
      channels: ["WhatsApp", "Posts", "Creators"],
      metaTitle: "Worked example: a salon's rebooking rhythm · Aurevia",
      metaDescription:
        "An invented neighbourhood salon worked through one quarter: appointment reminders, six-week rebook nudges, before-and-after posts with consent, and one local creator visit. Names and numbers are made up.",
      title: "A salon that stops losing the six-week customer",
      accent: "six-week customer",
      lede: "Two chairs, a part-time third on weekends, and a book of regulars who drift away for no reason anyone can name. The problem is not new customers; it is the ones who forget to come back.",
      readMinutes: 5,
      shop: [
        "A residential lane, mostly walk-ins and neighbours. The owner cuts; her sister handles the front and the phone.",
        "Appointments live in a paper diary. No-shows are common on Saturdays, and nobody has time to call the day before.",
        "Instagram exists, with 400 followers and a last post from a wedding season two years ago.",
      ],
      brief: [
        "Fewer Saturday no-shows.",
        "Bring regulars back on a rhythm instead of hoping.",
        "Show the work, so new neighbours pick this salon over the one on the main road.",
      ],
      weeks: [
        {
          title: "Reminders first",
          items: [
            "Every booking typed into a sheet with a number; the day-before reminder goes from the salon's WhatsApp with YES/NEW replies.",
            "A consent card at the chair: may we photograph the result and post it, first name only?",
          ],
        },
        {
          title: "The six-week nudge",
          items: [
            "Anyone whose last visit was six weeks ago gets one message with two open days.",
            "Two before-and-after posts a week, only with consent, always with the stylist's name.",
          ],
        },
        {
          title: "One creator visit",
          items: [
            "A local creator with a small, nearby following books a service and films the visit; the brief asks for honest, not glowing.",
            "The salon reposts the creator's video; the creator's audience sees a real lane, not a studio.",
          ],
        },
        {
          title: "Settle the rhythm",
          items: [
            "Reminders, nudges and two posts a week become the routine; the owner spends ten minutes on Monday approving the week.",
            "Reviews answered by name within a day.",
          ],
        },
      ],
      artefacts: [
        {
          kind: "whatsapp",
          label: "Six-week nudge",
          body: "Hi Neha, it has been about six weeks since your haircut with Pooja at Verma Family Salon. She has Thursday afternoon and Saturday 11 open this week. Want me to book one? — Ritu",
        },
        {
          kind: "post",
          label: "Before and after",
          body: "Layered cut and gloss for Anjali, who wanted it 'off my shoulders but still long'. 50 minutes, by Pooja. Shared with permission.",
        },
        {
          kind: "brief",
          label: "Creator brief, one paragraph",
          body: "Book a haircut like any customer. Film the lane, the wait, the chair, the result. Say what you honestly think. One reel, 45 seconds, posted on your account within a week; we repost with credit.",
        },
      ],
      watch: [
        { label: "Saturday no-shows", sample: "From 4–5 a week to 1–2" },
        { label: "Six-week nudges that turn into bookings", sample: "Roughly one in three" },
        { label: "Posts per week, with consent", sample: "Two, every week" },
        {
          label: "New customers who mention the creator video",
          sample: "A handful in the first month",
        },
      ],
      honest: [
        "Every figure here is invented to show the shape of the quarter, not to predict yours.",
        "Consent is the slow part: some weeks there are no photos, and that is fine.",
        "A creator visit is one honest video, not a guaranteed queue.",
      ],
    },
    "anand-tutorials": {
      name: "Anand Tutorials",
      trade: "Coaching centre",
      city: "Patna",
      season: "Admissions season, March to May",
      channels: ["Ads", "WhatsApp", "Google profile"],
      metaTitle: "Worked example: filling a coaching batch with demo classes · Aurevia",
      metaDescription:
        "An invented coaching centre worked through admissions season: a demo-class ad with a five-kilometre radius, WhatsApp seat booking, parent updates and a Google profile that answers the first question. Names and numbers are made up.",
      title: "A coaching centre that fills the batch with demo classes",
      accent: "demo classes",
      lede: "Two teachers, three rooms, classes 9 to 12. Admissions happen in ten weeks a year, and every year a few seats stay empty because the right parents never heard of the place.",
      readMinutes: 6,
      shop: [
        "Known by word of mouth in two colonies. A board outside, a landline that rings during class.",
        "Last year's admissions came from existing students' siblings and one pamphlet drop that nobody could measure.",
        "Parents ask the same four questions: fees, batch size, timings, results. Each is answered by phone, slowly.",
      ],
      brief: [
        "Fill the class 10 and class 12 batches before April ends.",
        "Stop losing enquiries to a landline nobody can reach.",
        "Let parents see the place before they visit.",
      ],
      weeks: [
        {
          title: "Answer the first question in public",
          items: [
            "Google profile: timings, subjects, photos of the rooms, and the four questions answered as posts.",
            "WhatsApp number with a bot for FEES, BATCH, TIMING and DEMO; DEMO books a seat and asks the student's name.",
          ],
        },
        {
          title: "The demo-class ad",
          items: [
            "One ad on Meta: 'Free demo class, class 10 maths, Saturday 10 a.m.', five-kilometre radius around the centre, parents 30–50.",
            "Click goes to WhatsApp, not a form. Tracking set up before a rupee is spent.",
          ],
        },
        {
          title: "Demo and follow-up",
          items: [
            "Seats confirmed the day before by message. After the demo, one message to each parent: what was covered, batch options, a date to decide by.",
            "Ad creative swapped for a photo from the actual demo, with permission.",
          ],
        },
        {
          title: "Keep the ones who joined",
          items: [
            "Weekly parent update: topic covered, test score, what is next.",
            "Ad paused when the batch fills; the money is not spent for its own sake.",
          ],
        },
      ],
      artefacts: [
        {
          kind: "ad",
          label: "The demo ad",
          body: "Free demo class: class 10 maths, Saturday 10 a.m.\nAnand Tutorials, Kankarbagh. Batches of 15, two teachers, timings that fit school. Tap to save a seat on WhatsApp.",
        },
        {
          kind: "whatsapp",
          label: "After the demo",
          body: "Hello Mrs Sinha, thank you for bringing Aarav today. We covered quadratic equations, the first chapter of the new session. The evening batch has 6 seats left; fees and timings are in the PDF attached. If you decide by the 20th, the seat stays his. — Anand sir",
        },
        {
          kind: "reply",
          label: "Bot, 'BATCH'",
          body: "Class 10: morning 7–9 (12 seats left) or evening 5–7 (6 seats left). Batches are 15 students, two teachers. Reply DEMO to attend a free class first.",
        },
      ],
      watch: [
        {
          label: "Ad spend to one demo seat booked",
          sample: "A little under the price of a textbook",
        },
        { label: "Demo seats booked over four Saturdays", sample: "61" },
        { label: "Demo attendees who joined", sample: "A bit over a third" },
        { label: "Enquiries answered by the bot without a call", sample: "Most of them" },
        { label: "Parent updates sent", sample: "Every Friday, every parent" },
      ],
      honest: [
        "These figures are drawn to look reasonable for a small centre; yours depend on area, fees and teachers.",
        "Ads need the Google profile and WhatsApp ready first, or the clicks go nowhere.",
        "We do not post results without the family's written permission, and we do not promise ranks.",
      ],
    },
  },
} as const;

export type CaseStudy = (typeof caseStudiesCopy.studies)[CaseSlug];
export type CaseArtefactKind = CaseStudy["artefacts"][number]["kind"];
