import { type SELF_ASSIGNABLE_ROLES, UserRole } from "@aurevia/shared";

/** User-facing strings for the new auth-flow pieces (role picker + role-aware
 *  ready/redirect copy). `check:copy` exempts this file by name. */

/** CREATOR | BUSINESS — the only roles the 2-card picker ever offers. */
export type SelfAssignableRole = (typeof SELF_ASSIGNABLE_ROLES)[number];

/** The decorative left panel on /login and /signup. */
export const brandPanel = {
  signupPoints: [
    "No card needed",
    "Free to look, you pay only when you hire",
    "Help in Hindi and English on WhatsApp",
  ],
  /** One photograph per screen: the shop owner on login, a creator at work on sign-up. */
  photo: {
    login: {
      src: "/images/auth/business.webp",
      alt: "A bakery owner in a striped apron standing at his shop door with his arms crossed, the counter and display behind him",
      caption: "Built for the person who opens the shutter every morning.",
    },
    signup: {
      src: "/images/auth/creator.webp",
      alt: "A young creator laughing while filming a short video at her desk, a phone on a tripod with a ring light, an opened parcel and a skincare jar in hand",
      caption:
        "Shops that need the word out, creators who know the neighbourhood. Both start here.",
    },
  },
} as const;

export const roleStep = {
  title: "How will you use Aurevia?",
  subtitle: "You can add the other role from your account menu later.",
  options: [
    {
      role: UserRole.CREATOR,
      title: "I'm a Creator",
      hint: "Make content and get paid work from local brands.",
    },
    {
      role: UserRole.BUSINESS,
      title: "I'm a Business",
      hint: "Run a shop, restaurant or brand, and hire creators.",
    },
  ] as const,
  settingUp: "Setting up…",
  allSet: "All set",
};

export const readyStep = {
  [UserRole.CREATOR]: {
    heading: "Your creator account is ready!",
    summary: "Next, build your profile so brands can find and hire you.",
    cta: "Start setup",
  },
  [UserRole.BUSINESS]: {
    heading: "Your business account is ready!",
    summary: "Next, tell us a bit about your business and post your first job.",
    cta: "Go to dashboard",
  },
} as const;

export const loggedInStep = {
  heading: "You're in!",
  redirecting: "Taking you to your dashboard…",
  noRoleHeading: "Welcome!",
  noRoleRedirecting: "Let's get you set up…",
};
