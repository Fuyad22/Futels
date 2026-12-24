// What Futels Web offers, shown on /futels-web: building, designing, marketing and looking after
// websites and apps. Keep it to work we actually do: no prices until they're set, no ranking
// or sales guarantees, no results we can't show. Ad budgets are paid to Meta/Google directly.

export type WebService = {
  slug: string;
  name: string;
  summary: string;
  includes: string[];
};

export type WebServiceGroup = {
  slug: string;
  title: string;
  intro: string;
  services: WebService[];
};

export const WEB_SERVICE_GROUPS: WebServiceGroup[] = [
  {
    slug: "build",
    title: "Websites and apps",
    intro: "New websites, web apps and Android apps, built from the ground up.",
    services: [
      {
        slug: "web-development",
        name: "Website development",
        summary: "A fast, modern website for your business, built from scratch.",
        includes: [
          "Business, shop, school and portfolio sites",
          "Easy for you to update later",
          "Domain, hosting and email set up",
          "Looks right on phones and computers",
        ],
      },
      {
        slug: "web-apps",
        name: "Web app development",
        summary: "Software that runs in the browser: dashboards, booking systems, portals and more.",
        includes: [
          "Logins, roles and admin panels",
          "Works on phones and computers, nothing to install",
          "Built to keep up as you get more users",
        ],
      },
      {
        slug: "android",
        name: "Android app development",
        summary: "An Android app for your customers or your team, ready for Google Play.",
        includes: [
          "Built with Flutter, so an iPhone version can follow",
          "Keeps working on a weak internet connection where it matters",
          "Published on Google Play for you",
        ],
      },
      {
        slug: "frontend",
        name: "Frontend development",
        summary: "The part people see and use: fast, clean pages that work in every browser.",
        includes: [
          "Your design turned into a working site",
          "Works with a keyboard and with screen readers",
          "React and Next.js",
        ],
      },
      {
        slug: "backend",
        name: "Backend development",
        summary: "The engine behind your site: data, logins, payments and links to other services.",
        includes: [
          "Secure sign-in and user accounts",
          "Connections to SMS, email and payment services",
          "APIs and databases (MongoDB, PostgreSQL)",
        ],
      },
    ],
  },
  {
    slug: "design",
    title: "Design",
    intro: "How your site looks, and how easy it is to use.",
    services: [
      {
        slug: "web-design",
        name: "Web design",
        summary: "A clean, modern look that fits your brand and helps people trust you.",
        includes: [
          "Layouts, colours and fonts chosen for your business",
          "Bangla and English text that’s easy to read",
          "Designs you see and approve before we build",
        ],
      },
      {
        slug: "ui-ux",
        name: "UI/UX design",
        summary: "Screens that are simple to use, so people find what they need and finish what they started.",
        includes: [
          "Clear steps for signing up, ordering and booking",
          "Clickable prototypes to try before building",
          "Fixes for the places where people get stuck",
        ],
      },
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
    ],
  },
  {
    slug: "marketing",
    title: "Marketing",
    intro: "Bring more people to your site, and see what’s working.",
    services: [
      {
        slug: "seo",
        name: "SEO: show up on Google",
        summary: "Help people find your site when they search on Google.",
        includes: [
          "Page titles, descriptions and headings that match what people search",
          "Google Search Console and a sitemap set up",
          "Google Business Profile for local businesses",
        ],
      },
      {
        slug: "meta-ads",
        name: "Meta ads: Facebook and Instagram",
        summary: "Ads that reach the right people on Facebook and Instagram.",
        includes: [
          "Campaign set-up and choosing who sees your ads",
          "Ad posts and short video ideas",
          "A monthly report: what you spent and what came of it",
          "Your ad budget goes to Meta directly; our fee is for the work",
        ],
      },
      {
        slug: "google-ads",
        name: "Google Ads",
        summary: "Show up at the top of Google when people search for what you sell.",
        includes: [
          "Search and YouTube campaigns",
          "Keywords and ads written with your customers in mind",
          "Calls, enquiries and sales from ads tracked",
          "Your ad budget goes to Google directly; our fee is for the work",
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
    ],
  },
  {
    slug: "run",
    title: "Speed, payments and security",
    intro: "Keep your site fast, take payments online and keep it safe.",
    services: [
      {
        slug: "speed",
        name: "Speed and efficiency",
        summary: "Pages open quickly, even on slow mobile internet.",
        includes: [
          "Smaller images, fonts and scripts",
          "Each page loads only what it needs",
          "Leaner code that costs less to host",
          "Speed measured before and after",
        ],
      },
      {
        slug: "sslcommerz",
        name: "Online payments with SSLCOMMERZ",
        summary: "Take payments on your site by bKash, Nagad, cards and bank, through SSLCOMMERZ.",
        includes: [
          "Checkout added to your site or app",
          "Payments recorded safely, receipts sent automatically",
          "Tested in SSLCOMMERZ’s test mode before going live",
          "You need your own SSLCOMMERZ merchant account; we help you apply",
        ],
      },
      {
        slug: "security",
        name: "Cyber security",
        summary: "Find and fix the weak spots in your website before someone else does.",
        includes: [
          "A check of your site, logins and server settings",
          "HTTPS, security headers and strong sign-in set up",
          "Regular backups and updates, so you can recover fast",
          "A plain-language report of what we found and fixed",
        ],
      },
    ],
  },
];

/** Questions people ask before a website job (the home page has the general ones). */
export const WEB_FAQ: { q: string; a: string }[] = [
  {
    q: "How much will it cost?",
    a: "It depends on what you need. Tell us what you want, and we send you the cost and the time in writing before any work starts.",
  },
  {
    q: "Can you improve the website I already have?",
    a: "Yes. We make websites work on phones, load faster and show up on Google. Send us the link and tell us what you’d like to fix.",
  },
  {
    q: "Whose name are the domain and hosting in?",
    a: "Yours. Domain names, hosting and ad budgets are paid to other companies and stay in your name.",
  },
  {
    q: "Do you work with clients outside Bangladesh?",
    a: "Yes. We work online, so we can work with you from anywhere. We speak English and Bangla.",
  },
];

export const WEB_STEPS: { title: string; body: string }[] = [
  { title: "Tell us what you need", body: "A website, an app, ads, or fixes to the site you have. Send a link if you have one." },
  { title: "We look and reply", body: "What we'd change and why, the cost and how long it takes. You decide whether to go ahead." },
  { title: "We do the work", body: "Changes are made and checked on phones and computers before anything goes live." },
  { title: "We show the difference", body: "Speed, search and visitor numbers from before and after, so you can see what changed." },
];

/** English names of the services in a "?services=a,b" list (unknown ones are dropped). */
export function webServiceNames(list: unknown): string[] {
  if (typeof list !== "string") return [];
  const all = new Map(WEB_SERVICE_GROUPS.flatMap((g) => g.services).map((s) => [s.slug, s.name]));
  return [...new Set(list.split(","))].map((slug) => all.get(slug)).filter((n): n is string => Boolean(n)).slice(0, 20);
}
