// The Futels lineup, shared by the homepage cards, the nav menu and the footer.
// Statuses must stay honest: nothing is marked available until it is.

export type ProductStatus = "in-development" | "planned" | "taking-projects";

export const STATUS_LABEL: Record<ProductStatus, string> = {
  "in-development": "In development",
  planned: "Planned",
  "taking-projects": "Taking projects",
};

export type Product = {
  key: "approvals" | "ai" | "education" | "developer";
  name: string;
  status: ProductStatus;
  /** Homepage anchor the menus link to. */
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
  href: "#how",
  summary: "Send work, collect one round of notes, get approved and paid.",
  description: "Send work, collect one round of notes, get approved and paid — all from a single link.",
  cta: { label: "Get early access", href: "#contact" },
};

export const PRODUCT_LINES: Product[] = [
  {
    key: "ai",
    name: "Futels AI",
    status: "planned",
    href: "#product-ai",
    summary: "Small AI tools for everyday business work.",
    description:
      "Small AI-powered tools for everyday business work — like turning a long thread of client feedback into a clear to‑do list.",
    cta: { label: "Get notified", href: "#contact" },
  },
  {
    key: "education",
    name: "Futels Education",
    status: "planned",
    href: "#product-education",
    summary: "Online degrees, courses and software for schools.",
    description:
      "Software for learning: online degree programmes with partner universities, courses and training, and tools for schools and coaching centres.",
    cta: { label: "Get notified", href: "#contact" },
  },
  {
    key: "developer",
    name: "Futels Developer",
    status: "taking-projects",
    href: "#product-developer",
    summary: "Custom websites and apps now, developer tools later.",
    description:
      "Custom websites, web apps and mobile apps, built for clients today — with developer tools and APIs to follow.",
    cta: { label: "Start a project", href: PROJECT_INQUIRY_HREF },
  },
];
