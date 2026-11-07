// The Futels lineup, shared by the homepage cards, the nav menu and the footer.
// Statuses must stay honest: nothing is marked available until it is.

export type ProductStatus = "in-development" | "planned" | "taking-projects";

export const STATUS_LABEL: Record<ProductStatus, string> = {
  "in-development": "In development",
  planned: "Planned",
  "taking-projects": "Taking projects",
};

export type Product = {
  key: "approvals" | "finance" | "ai" | "education" | "developer" | "web" | "agriculture" | "security";
  name: string;
  /** The word after "Futels" in the product's logo lockup. */
  brand: string;
  status: ProductStatus;
  /** Homepage anchor (as "/#id", so it works from any page). */
  href: string;
  /** One line for menus. */
  summary: string;
  /** Card copy on the homepage. */
  description: string;
  cta: { label: string; href: string };
  /** An optional second link under the card, e.g. past work for Futels Developer. */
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
    status: "planned",
    href: "/#product-finance",
    summary: "Invoices, receipts and payments for small businesses.",
    description:
      "Software for small businesses to send invoices, collect card, bKash and Nagad payments through licensed gateways like SSLCommerz, and keep simple accounts. Futels never holds customers' money.",
    cta: { label: "Get notified", href: "/#contact" },
  },
  {
    key: "ai",
    name: "Futels AI",
    brand: "AI",
    status: "in-development",
    href: "/#product-ai",
    summary: "Small AI tools for everyday business work.",
    description:
      "Small AI tools that save time on office work, like turning a long list of client comments into a clear to-do list.",
    // A separate app served at /futels-ai (a plain <a> on the card, not next/link).
    cta: { label: "Try Futels AI", href: "/futels-ai" },
  },
  {
    key: "education",
    name: "Futels Education",
    brand: "Education",
    status: "in-development",
    href: "/#product-education",
    summary: "Online courses, and tools for schools and coaching centres.",
    description:
      "Free online courses in Bangla, and simple tools for schools, madrasas, tutors and coaching centres to manage classes, fees and exam marks.",
    // A separate app served at /futels-education (a plain <a> on the card, not next/link).
    cta: { label: "See Futels Education", href: "/futels-education" },
  },
  {
    key: "developer",
    name: "Futels Developer",
    brand: "Developer",
    status: "taking-projects",
    href: "/#product-developer",
    summary: "Custom websites and apps, built for you.",
    description:
      "We build websites, web apps and mobile apps for businesses. Tell us what you need and we'll tell you the cost and how long it takes.",
    cta: { label: "Start a project", href: PROJECT_INQUIRY_HREF },
    more: { label: "See past work", href: "/work" },
  },
  {
    key: "web",
    name: "Futels Web",
    brand: "Web",
    status: "taking-projects",
    href: "/#product-web",
    summary: "Make the website you have faster, work on phones and get found.",
    description:
      "For the website you already have: make it work on every screen, load faster, show up in search (SEO) and see who visits with analytics.",
    cta: { label: "See Futels Web services", href: "/futels-web" },
    more: { label: "Ask about your website", href: WEB_INQUIRY_HREF },
  },
  {
    key: "agriculture",
    name: "Futels Agriculture",
    brand: "Agriculture",
    status: "in-development",
    href: "/#product-agriculture",
    summary: "A Bangla app for farmers: weather, crop diseases, prices.",
    description:
      "A Bangla app for farmers with local weather, a guide to common rice diseases and a notebook for crop prices. Checking a leaf photo for disease is being worked on.",
    // The Flutter web build in public/futels-agriculture (a plain <a> on the card, not next/link).
    cta: { label: "See Futels Agriculture", href: "/futels-agriculture" },
    // Built by futels-agriculture/app/tool/publish_apk.sh into public/downloads.
    more: { label: "Download the Android app (APK)", href: "/downloads/fosholbondhu.apk" },
  },
  {
    key: "security",
    name: "Futels Security",
    brand: "Security",
    status: "planned",
    href: "/#product-security",
    summary: "We find and fix security holes in websites and apps.",
    description:
      "We check websites and apps for security holes and help fix them before someone else finds them.",
    cta: { label: "Get notified", href: "/#contact" },
  },
];
