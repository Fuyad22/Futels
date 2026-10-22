// The Futels lineup, shared by the homepage cards, the nav menu and the footer.
// Statuses must stay honest: nothing is marked available until it is.

export type ProductStatus = "in-development" | "planned" | "taking-projects";

export const STATUS_LABEL: Record<ProductStatus, string> = {
  "in-development": "In development",
  planned: "Planned",
  "taking-projects": "Taking projects",
};

export type Product = {
  key: "approvals" | "finance" | "ai" | "education" | "developer" | "agriculture" | "security";
  name: string;
  status: ProductStatus;
  /** Homepage anchor (as "/#id", so it works from any page). */
  href: string;
  /** One line for menus. */
  summary: string;
  /** Card copy on the homepage. */
  description: string;
  cta: { label: string; href: string };
};

export const PROJECT_INQUIRY_HREF =
  "mailto:hello@futels.com?subject=Project%20inquiry%20%E2%80%94%20Futels%20Developer";

export const FIRST_TOOL: Product = {
  key: "approvals",
  name: "Client approvals",
  status: "in-development",
  href: "/#how",
  summary: "Send work, collect one round of notes, get approved and paid.",
  description: "Send work, collect one round of notes, get approved and paid — all from a single link.",
  cta: { label: "Get early access", href: "/#contact" },
};

export const PRODUCT_LINES: Product[] = [
  {
    key: "finance",
    name: "Futels Finance",
    status: "in-development",
    href: "/#product-finance",
    summary: "Payments infrastructure businesses build on.",
    description:
      "A payments platform for businesses to build on: accept card and mobile-wallet payments through one API, with wallets and payouts to follow.",
    cta: { label: "Get notified", href: "/#contact" },
  },
  {
    key: "ai",
    name: "Futels AI",
    status: "in-development",
    href: "/#product-ai",
    summary: "Small AI tools for everyday business work.",
    description:
      "Small AI-powered tools for everyday business work — like turning a long thread of client feedback into a clear to‑do list.",
    // A separate app served at /futels-ai (a plain <a> on the card, not next/link).
    cta: { label: "Try Futels AI", href: "/futels-ai" },
  },
  {
    key: "education",
    name: "Futels Education",
    status: "in-development",
    href: "/#product-education",
    summary: "Online degrees, courses and software for schools.",
    description:
      "Software for learning: online degree programmes with partner universities, courses and training, and tools for schools and coaching centres.",
    // A separate app served at /futels-education (a plain <a> on the card, not next/link).
    cta: { label: "See Futels Education", href: "/futels-education" },
  },
  {
    key: "developer",
    name: "Futels Developer",
    status: "taking-projects",
    href: "/#product-developer",
    summary: "Custom websites and apps now, developer tools later.",
    description:
      "Custom websites, web apps and mobile apps, built for clients today — with developer tools and APIs to follow.",
    cta: { label: "Start a project", href: PROJECT_INQUIRY_HREF },
  },
  {
    key: "agriculture",
    name: "Futels Agriculture",
    status: "in-development",
    href: "/#product-agriculture",
    summary: "Apps for farmers: advice, weather, prices, disease checks.",
    description:
      "Mobile apps for farmers: crop advice, local weather and market prices, and AI that spots plant disease from a photo of a leaf.",
    // The Flutter web build in public/futels-agriculture (a plain <a> on the card, not next/link).
    cta: { label: "See Futels Agriculture", href: "/futels-agriculture" },
  },
  {
    key: "security",
    name: "Futels Security",
    status: "planned",
    href: "/#product-security",
    summary: "Security audits, penetration testing and hardening.",
    description:
      "Security reviews for websites and apps: audits, penetration testing and hardening, so problems are found and fixed before attackers find them.",
    cta: { label: "Get notified", href: "/#contact" },
  },
];
