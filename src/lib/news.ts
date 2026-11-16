// Futels news: short, dated updates shown on /news, each with its own page.
// Only real, checkable events. Newest first. To add one, put a new entry at the top;
// the list page, the post page, the sitemap and the structured data all read from here.

export type NewsPost = {
  /** URL part: /news/<slug>. Never change it once published. */
  slug: string;
  /** Publication date, YYYY-MM-DD. */
  date: string;
  title: string;
  /** One or two sentences for the list and the search snippet. */
  summary: string;
  /** Paragraphs of the post. */
  body: string[];
  /** The product it is about, shown as a tag. */
  topic: "Company" | "Futels AI" | "Futels Education" | "Futels Agriculture" | "Futels Finance" | "Accounts";
  link?: { label: string; href: string };
  /** The post's own picture (a path in /public): shown in the list and on the post, and used when the post is shared. Without one, the list shows the product's icon. */
  image?: { src: string; alt: string; width: number; height: number };
};

export const NEWS: NewsPost[] = [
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
    link: { label: "Open ফসলবন্ধু", href: "/futels-agriculture" },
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
    link: { label: "Open ফসলবন্ধু", href: "/futels-agriculture" },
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
      "Chats stay in your own browser. AI can make mistakes, so check important answers before you use them.",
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

export function getNewsPost(slug: string): NewsPost | undefined {
  return NEWS.find((post) => post.slug === slug);
}

/** "21 October 2026" from "2026-10-21". */
export function formatNewsDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
