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

export const ratesEditor = {
  title: "Rate card",
  hint: "Shown grouped by platform on your page, always visible to visitors.",
};

export const readOnlyPanels = {
  reviews: {
    title: "Reviews",
    body: "Reviews come from clients when they approve a completed project — they cannot be edited. Use the switch in the section list to show or hide them.",
  },
  connections: {
    title: "Connections",
    body: "This section shows your accepted connections. Use the switch in the section list to show or hide it.",
  },
} as const;

export const workEditor = {
  title: "Work",
  counts: (n: number, max: number, featured: number, featuredMax: number) =>
    `${n}/${max} items · ${featured}/${featuredMax} featured`,
  kinds: {
    IMAGE: "Photo",
    REEL_LINK: "Reel link",
    VIDEO_LINK: "Video link",
    CAMPAIGN: "Campaign",
  } as Record<string, string>,
  add: (kind: string) => `Add ${kind.toLowerCase()}`,
  import: "Import projects",
  importTitle: "Import from completed projects",
  importHint: "Completed Aurevia projects become campaign cards with the client's name.",
  importEmpty: "No completed projects yet.",
  importOne: "Add",
  imported: "Added",
  untitled: "Untitled",
  featureToggle: (title: string) => `Feature "${title}"`,
  moveUp: (title: string) => `Move "${title}" up`,
  moveDown: (title: string) => `Move "${title}" down`,
  remove: (title: string) => `Remove "${title}"`,
  removed: (title: string) => `Removed "${title}".`,
  undo: "Undo",
  fieldTitle: "Title",
  fieldImage: "Image",
  fieldThumb: "Thumbnail (optional)",
  fieldUrl: "Link",
  fieldUrlOptional: "Link (optional)",
  fieldBrand: "Brand / client (optional)",
  fieldCategory: "Category (optional)",
  fieldViews: "Views (optional)",
  fieldLikes: "Likes (optional)",
  fieldDate: "Published (optional)",
  fieldFeatured: "Feature this",
  titleRequired: "Give it a title.",
  imageRequired: "Pick an image first.",
  linkRequired: "Paste the Instagram/YouTube/… link.",
  imageReady: "Image ready.",
  save: "Add to portfolio",
  cancel: "Cancel",
  failed: "Could not save this item.",
};

const listRowCopy = {
  moveUp: (name: string) => `Move "${name}" up`,
  moveDown: (name: string) => `Move "${name}" down`,
  edit: (name: string) => `Edit "${name}"`,
  remove: (name: string) => `Remove "${name}"`,
  save: "Save",
  cancel: "Cancel",
};

export const experienceEditor = {
  ...listRowCopy,
  title: "Experience",
  add: "Add experience",
  addTitle: "Add experience",
  editTitle: "Edit experience",
  empty: "Nothing yet. Brand collabs, agency work, events — add what you've done.",
  present: "Present",
  fieldTitle: "Role / what you did",
  fieldOrganisation: "Brand / organisation",
  fieldType: "Type",
  fieldLocation: "Location (optional)",
  fieldStart: "Start",
  fieldEnd: "End",
  fieldCurrent: "I still do this (Present)",
  fieldDescription: "Short description (optional)",
  failed: "Could not save. Check the dates and try again.",
};

export const trainingEditor = {
  ...listRowCopy,
  title: "Training & certifications",
  add: "Add training",
  addTitle: "Add training / certificate",
  editTitle: "Edit training / certificate",
  empty: "Nothing yet. Courses and certificates build trust with clients.",
  fieldName: "Course / certificate",
  fieldInstitute: "Institute",
  fieldYear: "Year",
  fieldCredential: "Credential link (optional)",
  fieldCertificate: "Certificate image (optional)",
  certificateReady: "Certificate ready.",
  uploadFailed: "Upload failed. Try a JPG, PNG or WebP.",
  failed: "Could not save. Check the fields and try again.",
};
