// Projects shown on /work. These were built by the founder before Futels; client work goes
// at the top once there is some to show (with the client's permission).
// Keep every line true: no user counts or results unless they can be backed up.

export type WorkLink = { label: string; href: string };

export type WorkProject = {
  slug: string;
  name: string;
  /** Who it was for and how it was built. */
  kind: string;
  status: "Live" | "Code";
  summary: string;
  highlights?: string[];
  stack: string[];
  links: WorkLink[];
  featured?: boolean;
};

export const WORK: WorkProject[] = [
  {
    slug: "mu-sphere",
    name: "MU Sphere",
    kind: "Campus app for the founder's university",
    status: "Live",
    summary:
      "A campus app for Android and the web: notices, events, class reminders, a live bus map, and MU AI, an assistant that finds past exam papers when you ask for them. The bus map is open to everyone; everything else needs a student email.",
    highlights: [
      "Class reminders as web push notifications, sent on time in Bangladesh time",
      "Student-only access checked by the database itself, not just the app",
      "An AI assistant that searches and reads uploaded exam papers",
    ],
    stack: ["Flutter", "Dart", "Supabase", "Gemini"],
    links: [{ label: "Open the web app", href: "https://mu-sphere.vercel.app" }],
    featured: true,
  },
  {
    slug: "mubus",
    name: "MUBUS",
    kind: "Campus bus tracker",
    status: "Live",
    summary:
      "Drivers share their location from a phone app, and students see each bus on a live map. One Flutter codebase builds the passenger, driver and admin apps, plus a web version of the passenger app.",
    highlights: ["Three Android apps from one codebase", "Live positions over Supabase Realtime"],
    stack: ["Flutter", "Dart", "Supabase"],
    links: [{ label: "Open the live map", href: "https://fuyad22.github.io/MUBUS/" }],
    featured: true,
  },
  {
    slug: "entity-recognition",
    name: "Entity Recognition System",
    kind: "Built with a classmate",
    status: "Code",
    summary:
      "A Flask web app that uses spaCy to find people, organisations, dates and more in any text and highlight them, with a JSON API and a Docker setup.",
    stack: ["Python", "spaCy", "Flask", "Docker"],
    links: [{ label: "Code on GitHub", href: "https://github.com/Fuyad22/Named_Entity_Detection" }],
  },
  {
    slug: "fake-news-detector",
    name: "Fake News Detector",
    kind: "Machine-learning project",
    status: "Code",
    summary: "A machine-learning model that classifies news articles as real or fake.",
    stack: ["Python", "Machine learning", "NLP"],
    links: [{ label: "Code on GitHub", href: "https://github.com/Fuyad22/Fake-News-Detector" }],
  },
  {
    slug: "studentlifehub",
    name: "StudentLifeHub",
    kind: "Website",
    status: "Live",
    summary: "A resource hub for student life: a static website, deployed on GitHub Pages.",
    stack: ["HTML", "CSS", "JavaScript"],
    links: [
      { label: "Visit the site", href: "https://fuyad22.github.io/StudentLifeHub/" },
      { label: "Code", href: "https://github.com/Fuyad22/StudentLifeHub" },
    ],
  },
];

export const PORTFOLIO_URL = "https://fuyad22.github.io/fuyad/";
