import type { Lang } from "@/lib/i18n-paths";

// Futels news: short, dated updates shown on /news (Bangla) and /en/news, each with its own page.
// Only real, checkable events.
//
// Posts live in the database (`news_posts`, see lib/news-store.ts) and are written in the admin dashboard
// (/admin/news). BUILT_IN_NEWS below are the posts from before the dashboard: they are copied into the database
// once, and shown as they are when there is no database (a local preview).

export const NEWS_TOPICS = [
  "Company",
  "Futels AI",
  "Futels Education",
  "Futels Agriculture",
  "Futels Climate",
  "Futels Shield",
  "Futels Security",
  "Futels Finance",
  "Accounts",
] as const;
export type NewsTopic = (typeof NEWS_TOPICS)[number];

/** The same text in English and Bangla. An empty Bangla text shows the English one. */
export type Bilingual = { en: string; bn: string };

export type NewsPost = {
  id: string;
  /** URL part: /news/<slug>. Locked once the post has been published. */
  slug: string;
  /** Publication date, YYYY-MM-DD. */
  date: string;
  topic: NewsTopic;
  title: Bilingual;
  /** One or two sentences for the list and the search snippet. */
  summary: Bilingual;
  /** Paragraphs of the post. */
  body: { en: string[]; bn: string[] };
  /** A button under the post: a path on this site (/futels-ai) or a full https:// address. */
  link?: { href: string; label: Bilingual };
  /** The post's own picture: shown in the list and on the post, and used when the post is shared. */
  image?: { src: string; width: number; height: number; alt: Bilingual };
  status: "draft" | "published";
  /** First published (ISO time). Once set, the slug can't change. */
  publishedAt?: string;
  /** ISO time. */
  updatedAt: string;
  /** Emailed to the news list (each post at most once). */
  emailed?: { status: "sending" | "sent" | "partial"; at: string; sent: number; total: number };
};

/** A post in one language, as the pages show it. */
export type NewsView = {
  slug: string;
  date: string;
  topic: NewsTopic;
  title: string;
  summary: string;
  body: string[];
  link?: { href: string; label: string };
  image?: { src: string; width: number; height: number; alt: string };
};

const pick = (text: Bilingual, lang: Lang) => (lang === "bn" && text.bn.trim() ? text.bn : text.en);

export function localizeNews(post: NewsPost, lang: Lang): NewsView {
  const body = lang === "bn" && post.body.bn.some((p) => p.trim()) ? post.body.bn : post.body.en;
  return {
    slug: post.slug,
    date: post.date,
    topic: post.topic,
    title: pick(post.title, lang),
    summary: pick(post.summary, lang),
    body,
    ...(post.link ? { link: { href: post.link.href, label: pick(post.link.label, lang) } } : {}),
    ...(post.image ? { image: { src: post.image.src, width: post.image.width, height: post.image.height, alt: pick(post.image.alt, lang) } } : {}),
  };
}

/** "Futels AI opens!" -> "futels-ai-opens". Latin letters and digits only (a Bangla title gives ""). */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Paragraphs from a text box: split on blank lines, trimmed, empty ones dropped. */
export function toParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** The posts from before the dashboard, in their old shape (English, Bangla from the site dictionary). */
export type BuiltInNewsPost = {
  slug: string;
  date: string;
  title: string;
  summary: string;
  body: string[];
  topic: NewsTopic;
  link?: { label: string; href: string };
  image?: { src: string; alt: string; width: number; height: number };
};

export const BUILT_IN_NEWS: BuiltInNewsPost[] = [
  {
    slug: "meet-the-founder-fuyad-hassan",
    date: "2026-11-15",
    title: "Meet the founder: Fuyad Hassan",
    summary:
      "Futels now has a page about its founder and CEO, Fuyad Hassan, with his background and the profiles that show who is behind the company.",
    body: [
      "Futels now has a page about its founder and CEO, Fuyad Hassan, at futels.com/founder. It says who he is, what he does at Futels and what he has built.",
      "The page links to his profiles on LinkedIn, GitHub and Instagram, and to his portfolio, so anyone can check that a real person is behind Futels.",
      "Fuyad is a software engineering student and a full-stack and machine-learning developer. He designs, builds and launches every Futels product himself.",
    ],
    topic: "Company",
    link: { label: "About the founder", href: "/founder" },
    image: { src: "/team/fuyad-hassan.jpg", alt: "Fuyad Hassan, Founder & CEO of Futels Technology", width: 800, height: 800 },
  },
  {
    slug: "futels-finance-licensed-payment-gateways",
    date: "2026-11-06",
    title: "Futels Finance will use licensed payment gateways",
    summary:
      "Futels Finance is planned as invoice and payment software for businesses, built on licensed Bangladeshi payment gateways such as SSLCommerz.",
    body: [
      "Futels Finance is the part of Futels that will help businesses send invoices and take payments online. It is still planned, not built.",
      "We decided how it will work: payments will go through licensed payment gateways in Bangladesh, such as SSLCommerz, which handle cards and mobile wallets. Futels will never hold customers' money itself.",
      "Our Trust, Privacy and Terms pages now describe this plan. We will announce Futels Finance here when it opens.",
    ],
    topic: "Futels Finance",
    link: { label: "Read how we protect payments", href: "/trust" },
  },
  {
    slug: "rice-leaf-checker-field-photos",
    date: "2026-11-05",
    title: "A new rice leaf checker, trained on photos from real fields",
    summary:
      "The photo check in the ফসলবন্ধু farmer app has a new version, trained with photos taken in rice fields instead of only lab photos. It is still a test version.",
    body: [
      "ফসলবন্ধু, the Bangla farmer app from Futels Agriculture, can look at a photo of a rice leaf and suggest which common disease it might have.",
      "The first version learned mostly from clean photos taken in a lab, and it did poorly on photos taken by farmers in the field. The new version was trained with real field photos, and it does much better on them in our own tests.",
      "It is still a test version and it can be wrong. The app says so, and farmers should confirm a disease with a local agriculture officer before spending money on treatment.",
    ],
    topic: "Futels Agriculture",
    link: { label: "Open ফসলবন্ধু", href: "/futels-agriculture/app" },
  },
  {
    slug: "one-futels-account",
    date: "2026-10-22",
    title: "One Futels account for every app",
    summary:
      "Futels accounts now run on one sign-in system, built so the same account works across every Futels app, with two-step login.",
    body: [
      "Futels accounts now run on one sign-in system, so one account can be used across futels.com and the Futels apps instead of a separate login for each.",
      "You can sign in with an email address, and turn on two-step login with an authenticator app in Account and security.",
      "Sign-in is handled by Clerk, a company that specialises in secure logins, so Futels never sees your password.",
    ],
    topic: "Accounts",
    link: { label: "Create an account", href: "/signup" },
  },
  {
    slug: "fosolbondhu-farmer-app-online",
    date: "2026-10-22",
    title: "ফসলবন্ধু, a Bangla app for rice farmers, is online",
    summary:
      "The first Futels Agriculture app is online: local weather, a guide to common rice diseases and a crop price notebook, all in Bangla.",
    body: [
      "ফসলবন্ধু (Fosolbondhu) is a free Bangla app for rice farmers from Futels Agriculture. It opens in the browser on any phone, with nothing to install.",
      "It shows the weather for the farmer's own union or ward, explains the common rice diseases with pictures and what to do about each, and keeps a simple notebook of crop prices.",
      "It is an early version. We are working with farmers to learn what helps most in the field.",
    ],
    topic: "Futels Agriculture",
    link: { label: "Open ফসলবন্ধু", href: "/futels-agriculture/app" },
  },
  {
    slug: "futels-ai-early-access",
    date: "2026-10-21",
    title: "Futels AI opens in early access",
    summary:
      "Futels AI is online with four tools in Bangla and English: a chat assistant, a business writer, a client-feedback to-do maker and an exam question maker.",
    body: [
      "Futels AI is a set of small AI tools for everyday work in Bangla and English, free to try in early access.",
      "Chat answers questions and helps you plan and write. Business writer drafts Facebook posts, product descriptions and customer replies from the facts you give. Feedback to To-do turns a long client message thread into a clear list of who does what. Exam question maker writes multiple-choice questions with answers, from Class 1 to admission tests.",
      "Your chat history is saved only in your own browser. To be answered, what you type goes to the company that runs the AI model, such as Google, so leave out private details. AI can make mistakes, so check important answers before you use them.",
    ],
    topic: "Futels AI",
    link: { label: "Try Futels AI", href: "/futels-ai" },
  },
  {
    slug: "futels-education-first-version",
    date: "2026-10-21",
    title: "Futels Education: the first version for coaching centres",
    summary:
      "The first version of Futels Education is online as a working demo: attendance, monthly fees with receipts and exam results, on a phone.",
    body: [
      "Futels Education is software for schools, madrasas, tutors and coaching centres that still run on register books and spreadsheets.",
      "The first version covers the daily work: classes and students, attendance in a few taps, monthly fees with numbered receipts, and exam results with ranks and grades.",
      "It is a working demo with sample data for now. We are preparing a pilot with a small number of real centres before it opens to everyone.",
    ],
    topic: "Futels Education",
    link: { label: "See Futels Education", href: "/futels-education" },
  },
  {
    slug: "futels-technology-founded",
    date: "2026-09-11",
    title: "Futels Technology is founded",
    summary:
      "Fuyad Hassan started Futels Technology in Bangladesh to build simple software for everyday work, in Bangla and English.",
    body: [
      "Futels Technology (Futels, short for Future Intelligence Tools) started in September 2026 in Bangladesh.",
      "The idea is simple: build small, clear software for the everyday work of schools, farmers and small businesses, in Bangla and English, and build websites and apps for businesses that need them.",
      "Futels was founded by Fuyad Hassan, a software engineering student and full-stack and machine-learning developer.",
    ],
    topic: "Company",
    link: { label: "About the founder", href: "/founder" },
  },
];

/** "21 October 2026" from "2026-10-21". */
export function formatNewsDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Newest first: by date, then the most recently published. */
export function sortNews<T extends Pick<NewsPost, "date" | "publishedAt" | "updatedAt">>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
}

/** "5 Dec 2026, 2:30 PM", in Bangladesh time (for the admin dashboard). */
export function formatDhakaTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  });
}

/** Today in Bangladesh, YYYY-MM-DD. */
export function dhakaToday(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}
