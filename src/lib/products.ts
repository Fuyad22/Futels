// The Futels lineup, shared by the homepage cards, the nav menu and the footer.
// Statuses must stay honest: nothing is marked available until it is.

export type ProductStatus = "available" | "in-development" | "planned" | "taking-projects";

export const STATUS_LABEL: Record<ProductStatus, string> = {
  available: "Available",
  "in-development": "In development",
  planned: "Planned",
  "taking-projects": "Taking projects",
};

export type Product = {
  key: "approvals" | "finance" | "ai" | "education" | "developer" | "web" | "agriculture" | "climate" | "shield" | "library" | "security";
  name: string;
  /** The word after "Futels" in the product's logo lockup. */
  brand: string;
  status: ProductStatus;
  /** Where the menu and the footer send people: the product's page, or its card on the homepage ("/#id"). */
  href: string;
  /** One line for menus and the small homepage cards. */
  summary: string;
  /** The longer line, on the big homepage cards. */
  description: string;
  cta: { label: string; href: string };
  /** An optional second link on the card, e.g. "Start a project". */
  more?: { label: string; href: string };
};

// Both open the /contact form with the right topic already chosen.
export const PROJECT_INQUIRY_HREF = "/contact?topic=project";

export const WEB_INQUIRY_HREF = "/contact?topic=web";

/** Client approvals is hidden until it launches: off, /approvals and /new send people to the dashboard
 * and no new requests can be created. Existing client links (/r/…) keep working. */
export const APPROVALS_LIVE = false;

// Client approvals: hidden from the public site until it launches (the /approvals app code is kept).
export const FIRST_TOOL: Product = {
  key: "approvals",
  name: "Client approvals",
  brand: "Approvals",
  status: "in-development",
  href: "/#how",
  summary: "Get client work approved and paid from one link.",
  description: "Send your work to a client as one link. They leave notes, approve it and pay the deposit, with no back-and-forth emails.",
  cta: { label: "Get early access", href: "/#contact" },
};

export const PRODUCT_LINES: Product[] = [
  {
    key: "finance",
    name: "Futels Finance",
    brand: "Finance",
    status: "taking-projects",
    href: "/finance",
    summary: "Money planning and finance tools for small businesses.",
    description:
      "Budgets, cash flow, pricing and simple bookkeeping, planned with you. Finance software tools, like invoices paid by bKash or Nagad, are on the way.",
    cta: { label: "See Futels Finance", href: "/finance" },
  },
  {
    key: "ai",
    name: "Futels AI",
    brand: "AI",
    status: "in-development",
    href: "/#product-ai",
    summary: "Ask, write and study in Bangla or English.",
    description:
      "Small AI helpers that save you time at work. For example, turn a long client chat into a clear to-do list.",
    // A separate app served at /futels-ai (a plain <a> on the card, not next/link).
    cta: { label: "Try Futels AI", href: "/futels-ai" },
  },
  {
    key: "education",
    name: "Futels Education",
    brand: "Education",
    status: "available",
    href: "/#product-education",
    summary: "Courses, and tools for schools and coaching centres.",
    description:
      "Free courses in Bangla, and easy tools for schools, madrasas, tutors and coaching centres: attendance, fees and exam results.",
    // A separate app served at /futels-education (a plain <a> on the card, not next/link).
    cta: { label: "See Futels Education", href: "/futels-education" },
  },
  {
    key: "developer",
    name: "Futels Developer",
    brand: "Developer",
    status: "taking-projects",
    href: "/futels-developer",
    summary: "Custom software tools, made for your work.",
    description:
      "Need a software tool made just for your business? Billing, stock, staff, reports or anything your team does by hand. Tell us how you work, and we’ll tell you the cost and the time before we start. After it’s live, an optional monthly care plan covers hosting and fixes.",
    cta: { label: "See Futels Developer", href: "/futels-developer" },
    more: { label: "Start a project", href: PROJECT_INQUIRY_HREF },
  },
  {
    key: "web",
    name: "Futels Web",
    brand: "Web",
    status: "taking-projects",
    href: "/futels-web",
    summary: "Websites, apps, ads and online payments.",
    description:
      "We design and build websites, web apps and Android apps, bring you customers with SEO and Meta and Google ads, set up SSLCOMMERZ payments and keep it all secure.",
    cta: { label: "See Futels Web services", href: "/futels-web" },
    more: { label: "Get a quote", href: WEB_INQUIRY_HREF },
  },
  {
    key: "agriculture",
    name: "Futels Agriculture",
    brand: "Agriculture",
    status: "in-development",
    href: "/#product-agriculture",
    summary: "A Bangla app for farmers: weather, crop diseases, prices.",
    description:
      "A free Bangla app for farmers: local weather, a guide to rice diseases and a notebook for crop prices. Checking a leaf for disease from a photo is being tested.",
    // The product page; the farmer app itself (Flutter web build) is at /futels-agriculture/app.
    cta: { label: "See Futels Agriculture", href: "/futels-agriculture" },
  },
  {
    key: "climate",
    name: "Futels Climate",
    brand: "Climate",
    status: "in-development",
    href: "/futels-climate",
    summary: "Weather for every union, and the climate of all 64 districts.",
    description:
      "Right now’s weather and the next 7 days for your own union, updating by itself, and all 64 districts on one map with their climate since 1981. Free.",
    cta: { label: "See Futels Climate", href: "/futels-climate" },
  },
  {
    key: "shield",
    name: "Futels Shield",
    brand: "Shield",
    status: "available",
    href: "/futels-shield",
    summary: "Tells you if a message or link is a scam.",
    description:
      "Tells you, in Bangla, if a message or link is a scam, and stops calls from numbers you block before they ring. Free, for Android.",
    cta: { label: "See Futels Shield", href: "/futels-shield" },
  },
  {
    key: "library",
    name: "Futels Library",
    brand: "Library",
    status: "in-development",
    href: "/futels-library",
    summary: "Free books, Bangla classics, research and theses.",
    description:
      "Find any book and read the free ones right here: Bangla classics, research papers and theses from around the world, and NCTB school textbooks. Free, no account.",
    cta: { label: "See Futels Library", href: "/futels-library" },
  },
  {
    key: "security",
    name: "Futels Security",
    brand: "Security",
    status: "taking-projects",
    href: "/futels-security",
    summary: "We find and fix security holes.",
    description:
      "Check your website for free in about ten seconds. Then we fix the holes we find, before someone else finds them.",
    cta: { label: "Check your website free", href: "/futels-security" },
  },
];
