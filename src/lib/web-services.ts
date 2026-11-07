// What Futels Web offers, shown on /futels-web: making an existing website better.
// Building new sites and apps is Futels Developer. Keep it to work we actually do:
// no prices until they're set, no ranking guarantees, no results we can't show.

export type WebService = {
  slug: string;
  name: string;
  summary: string;
  includes: string[];
};

export const WEB_SERVICES: WebService[] = [
  {
    slug: "responsive-design",
    name: "Works on every screen",
    summary: "Your site looks right and is easy to use on phones, tablets and computers.",
    includes: [
      "Fix layouts that break or overflow on small screens",
      "Readable text and buttons big enough to tap",
      "Checked at real phone, tablet and desktop sizes",
    ],
  },
  {
    slug: "speed",
    name: "Loads faster",
    summary: "Pages open quickly, even on slow mobile internet.",
    includes: [
      "Smaller images, fonts and scripts",
      "Each page loads only what it needs",
      "Speed measured before and after",
    ],
  },
  {
    slug: "seo",
    name: "Shows up on Google",
    summary: "Help people find your site when they search on Google.",
    includes: [
      "Page titles, descriptions and headings that match what people search",
      "Google Search Console and a sitemap set up",
      "Google Business Profile for local businesses",
    ],
  },
  {
    slug: "analytics",
    name: "Know your visitors",
    summary: "See how many people visit, where they come from and what they do.",
    includes: [
      "Google Analytics 4, or a privacy-friendly alternative",
      "Track the actions that matter: enquiries, calls, orders",
      "A simple dashboard you can read without help",
    ],
  },
];

export const WEB_STEPS: { title: string; body: string }[] = [
  { title: "Send us your website", body: "The link, and what you'd like to be better: more enquiries, faster pages, showing up on Google." },
  { title: "We look and reply", body: "What we'd change and why, the cost and how long it takes. You decide whether to go ahead." },
  { title: "We do the work", body: "Changes are made and checked on phones and computers before anything goes live." },
  { title: "We show the difference", body: "Speed, search and visitor numbers from before and after, so you can see what changed." },
];
