// Topics on the /contact form, shared by the form (client) and the action (server).
// Links can preselect one with /contact?topic=<key>.
export const CONTACT_TOPICS = {
  project: "Custom software for my business",
  web: "Improve my current website",
  finance: "Finance planning or tools",
  product: "A Futels product",
  security: "A security check",
  api: "Futels API or plugins (paid plan)",
  support: "Help with my account",
  other: "Something else",
} as const;

export type ContactTopic = keyof typeof CONTACT_TOPICS;

export function isContactTopic(value: unknown): value is ContactTopic {
  return typeof value === "string" && Object.hasOwn(CONTACT_TOPICS, value);
}

/** Where contact messages go on Formspree. Sent from the visitor's browser (that's how
 * Formspree expects forms to arrive; posts from a server get filed as spam). */
export const FORMSPREE_ENDPOINT = "https://formspree.io/f/xaeezvba";
