// The models people can choose on the Futels AI page (/futels-ai). Each has a name people in Bangladesh know
// (rivers and the national flower), and the page always says honestly which model answers underneath.
// Safe for the browser: no keys here. Which models are switched on is decided on the server (ai-chat.ts).

export type AiModelId = "shapla" | "padma" | "meghna" | "teesta";

export type AiModel = {
  id: AiModelId;
  /** The name on the page. */
  name: { en: string; bn: string };
  /** What runs underneath, shown under the name. */
  engine: string;
  maker: "Futels" | "Anthropic";
  /** One line: why you'd pick it (English; Bangla comes from i18n-bn.ts). */
  tagline: string;
  /** Short "good for" tags (English; Bangla from i18n-bn.ts). */
  goodFor: string[];
  /** Relative speed and depth, 1–3, drawn as dots. */
  speed: 1 | 2 | 3;
  depth: 1 | 2 | 3;
};

export const AI_MODELS: AiModel[] = [
  {
    id: "padma",
    name: { en: "Padma", bn: "পদ্মা" },
    engine: "Claude Opus 5.5",
    maker: "Anthropic",
    tagline: "The strongest. For long writing, hard questions and careful work.",
    goodFor: ["Reports and letters", "Hard questions", "Exam papers"],
    speed: 1,
    depth: 3,
  },
  {
    id: "meghna",
    name: { en: "Meghna", bn: "মেঘনা" },
    engine: "Claude Sonnet 5.5",
    maker: "Anthropic",
    tagline: "Fast and smart. A good choice for most everyday work.",
    goodFor: ["Business messages", "To-do lists", "Summaries"],
    speed: 2,
    depth: 2,
  },
  {
    id: "teesta",
    name: { en: "Teesta", bn: "তিস্তা" },
    engine: "Claude Haiku 5.5",
    maker: "Anthropic",
    tagline: "The fastest. For quick answers, translation and short replies.",
    goodFor: ["Quick answers", "Translation", "Spelling and grammar"],
    speed: 3,
    depth: 1,
  },
  {
    id: "shapla",
    name: { en: "Shapla", bn: "শাপলা" },
    engine: "Futels LM",
    maker: "Futels",
    tagline: "Our own model, trained in Bangladesh for Bangla and English. Still learning.",
    goodFor: ["Trying our own AI", "Short Bangla replies"],
    speed: 3,
    depth: 1,
  },
];

export const DEFAULT_MODEL: AiModelId = "meghna";

export const isAiModelId = (value: unknown): value is AiModelId =>
  typeof value === "string" && AI_MODELS.some((m) => m.id === value);

// What the person wants done. Each task adds one instruction for the model and changes the examples on the page.
export type AiTaskId = "chat" | "write" | "todo" | "exam";

export const AI_TASKS: { id: AiTaskId; label: string; hint: string; placeholder: string; examples: string[] }[] = [
  {
    id: "chat",
    label: "Chat",
    hint: "Ask anything, in Bangla or English.",
    placeholder: "Write your question…",
    examples: [
      "বিকাশে ব্যবসার অ্যাকাউন্ট খুলতে কী কী লাগে?",
      "Explain VAT on a small shop’s sales in simple words.",
      "আমার দোকানের নাম রাখার জন্য ৫টা আইডিয়া দাও",
    ],
  },
  {
    id: "write",
    label: "Writer",
    hint: "Business messages, posts, notices and letters.",
    placeholder: "What should I write? Say who it’s for and the tone…",
    examples: [
      "গ্রাহককে বকেয়া টাকার জন্য ভদ্রভাবে মনে করিয়ে দেওয়ার মেসেজ লিখে দাও",
      "A Facebook post for our Eid sale: 20% off all sarees, 3 days only",
      "অফিস ছুটির নোটিশ: ঈদ উপলক্ষে ৫ দিন বন্ধ থাকবে",
    ],
  },
  {
    id: "todo",
    label: "To-do list",
    hint: "Paste a client chat or meeting notes, get a clear to-do list.",
    placeholder: "Paste the chat, email or notes here…",
    examples: [
      "ক্লায়েন্ট বলেছে: লোগো একটু বড় করো, রং আরও উজ্জ্বল, আর শুক্রবারের মধ্যে মেনু পেজ শেষ করো। দাম পেজে বিকাশ নম্বর দিও।",
      "Meeting notes: Rahim sends the quote by Monday. Nusrat fixes the login bug. We need the client’s photos before the launch on the 20th.",
    ],
  },
  {
    id: "exam",
    label: "Exam questions",
    hint: "Name a class and topic, or paste a lesson.",
    placeholder: "Class, subject and topic, or paste the lesson…",
    examples: [
      "পঞ্চম শ্রেণির বিজ্ঞান: উদ্ভিদের খাদ্য তৈরি নিয়ে ৫টা বহুনির্বাচনী প্রশ্ন, উত্তরসহ",
      "Class 8 English grammar: 5 fill-in-the-gap questions on tenses, with answers",
    ],
  },
];

export const isAiTaskId = (value: unknown): value is AiTaskId =>
  typeof value === "string" && AI_TASKS.some((t) => t.id === value);
