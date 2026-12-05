/** User-facing strings for the portfolio editor (`/creator/portfolio`). */
export const editorCopy = {
  title: "Portfolio",
  subtitle: "What the world sees at your public page. Changes go live as you save.",
  preview: "Preview",
  copyLink: "Copy link",
  linkCopied: "Copied",
  score: (percent: number) => `${percent}% complete`,
  scoreLabel: "Portfolio completeness",
  savedJustNow: "Saved · just now",
  savedAgo: (seconds: number) =>
    seconds < 60 ? `Saved · ${seconds} s ago` : `Saved · ${Math.floor(seconds / 60)} min ago`,
  saving: "Saving…",
  saveFailed: "Could not save. Retrying may help.",
  // Section list
  sectionsTitle: "Sections",
  sectionsHint: "Drag or use the arrows to reorder. Hidden sections stay saved.",
  moveUp: (label: string) => `Move ${label} up`,
  moveDown: (label: string) => `Move ${label} down`,
  toggle: (label: string) => `Show ${label} on the public page`,
  lockedHint: "Always shown",
  // Display panel
  displayTitle: "Display",
  accentLabel: "Accent colour",
  accents: {
    primary: "Indigo",
    accent: "Orange",
    success: "Green",
    info: "Blue",
  } as Record<string, string>,
  showClientNames: "Show client names on imported projects",
  showFollowerCounts: "Show follower counts",
  // Missing panel
  missingTitle: "To reach 100%",
  missingDone: "Everything is in place. Your portfolio is complete.",
  missingLabels: {
    hero: "Add a cover photo, profile photo and headline",
    about: "Write a bio and pick your niche",
    social: "Add at least one platform",
    work: "Add at least 3 work items",
    experience: "Add an experience",
    training: "Add a training or certificate",
    rates: "Add your rate card",
  } as Record<string, string>,
  missingWeight: (weight: number) => `+${weight}%`,
  // Placeholder for panels that arrive in later tasks
  editElsewhere: (label: string, where: string) => `${label} is edited in ${where} for now.`,
  comingSoon: "This section's editor is on its way. The public page already shows your saved data.",
};

export const socialEditor = {
  title: "Social",
  hint: "The follower-count toggle lives under Display. The primary platform shows first on your page.",
};

export const heroPanelCopy = {
  title: "Hero & About",
  changeCover: "Change cover",
  changeAvatar: "Change photo",
  fileLabel: "Choose an image",
  uploadFailed: "Upload failed. Try a JPG, PNG or WebP under 5 MB.",
  headline: "Headline",
  headlinePlaceholder: "e.g. Comedy creator · Punjabi + Hindi",
  availability: "Availability",
  availabilityLabels: {
    OPEN: "Open to work",
    BUSY: "Booked for now",
    NOT_AVAILABLE: "Not taking work",
  } as Record<string, string>,
  availableFrom: "Free from",
  workModes: "Available for",
  workModeLabels: { REMOTE: "Remote", ON_SITE: "On-site", TRAVEL: "Will travel" } as Record<
    string,
    string
  >,
  audience: "Audience snapshot",
  audienceNote: "(self-reported, shown with that label)",
  topCities: "Top cities (comma-separated, max 5)",
  topCitiesPlaceholder: "Delhi, Gurugram, Noida",
  ageRange: "Age range",
  women: "Women %",
  men: "Men %",
  save: "Save section",
  failed: "Could not save. Check the fields and try again.",
};
