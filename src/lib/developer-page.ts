// The words on /futels-developer (src/components/pages/futels-developer.tsx).
// Everything promised here is already in the refund policy, the terms or the help guide: keep it that way.
import type { Lang } from "@/lib/i18n-paths";

export type Text = { en: string; bn: string };

// ───────────────────────────────────────────── what each kind of business writes down today

export type Kind = { slug: string; name: Text; ask: Text; books: { book: Text; soft: Text }[] };

export const KINDS: Kind[] = [
  {
    slug: "shop",
    name: { en: "Shop or wholesale", bn: "দোকান বা পাইকারি" },
    ask: { en: "I run a shop or wholesale business", bn: "আমার দোকান বা পাইকারি ব্যবসা" },
    books: [
      { book: { en: "Sales ledger", bn: "বিক্রির খাতা" }, soft: { en: "Make a bill, and the day’s sales and profit are counted", bn: "বিল কাটলেই দিনের বিক্রি আর লাভ হিসাব হয়ে যায়" } },
      { book: { en: "Dues ledger", bn: "বাকির খাতা" }, soft: { en: "Who owes how much, and for how many days, at a glance", bn: "কার কাছে কত বাকি, কত দিনের, এক নজরে" } },
      { book: { en: "Stock ledger", bn: "স্টকের খাতা" }, soft: { en: "Every sale comes off the stock, and you’re told before something runs out", bn: "বিক্রি হলেই স্টক কমে, মাল ফুরানোর আগেই জানায়" } },
      { book: { en: "Supplier accounts", bn: "মহাজনের হিসাব" }, soft: { en: "Who you need to pay, how much and by when", bn: "কাকে কত টাকা দিতে হবে, কবের মধ্যে" } },
    ],
  },
  {
    slug: "factory",
    name: { en: "Factory", bn: "কারখানা" },
    ask: { en: "I run a factory", bn: "আমার কারখানা" },
    books: [
      { book: { en: "Order book", bn: "অর্ডারের খাতা" }, soft: { en: "Which stage each order is at, and when it must go out", bn: "কোন অর্ডার কোন ধাপে আছে, কবে পাঠাতে হবে" } },
      { book: { en: "Raw materials", bn: "কাঁচামালের খাতা" }, soft: { en: "What you have, what the next order needs, and what to buy", bn: "কী আছে, পরের অর্ডারে কী লাগবে, কী কিনতে হবে" } },
      { book: { en: "Production ledger", bn: "উৎপাদনের খাতা" }, soft: { en: "How much each line made today", bn: "কোন লাইনে আজ কতটা তৈরি হলো" } },
      { book: { en: "Attendance book", bn: "হাজিরা খাতা" }, soft: { en: "Pay worked out from attendance and overtime", bn: "হাজিরা আর ওভারটাইম থেকে বেতন নিজে থেকেই হিসাব হয়" } },
    ],
  },
  {
    slug: "restaurant",
    name: { en: "Restaurant", bn: "রেস্টুরেন্ট" },
    ask: { en: "I run a restaurant", bn: "আমার রেস্টুরেন্ট" },
    books: [
      { book: { en: "Order slips", bn: "অর্ডারের স্লিপ" }, soft: { en: "An order taken at the table shows up in the kitchen", bn: "টেবিলে অর্ডার নিলেই রান্নাঘরে দেখা যায়" } },
      { book: { en: "Bill book", bn: "বিলের বই" }, soft: { en: "Bills by table, and split when guests ask", bn: "টেবিল ধরে বিল, চাইলে ভাগ করে দেওয়া যায়" } },
      { book: { en: "Shopping list", bn: "বাজারের ফর্দ" }, soft: { en: "What to buy and what it cost, day by day", bn: "কী কিনতে হবে আর কত খরচ হলো, দিন ধরে" } },
      { book: { en: "Daily accounts", bn: "দিনের হিসাব" }, soft: { en: "Matches sales and costs with the cash in hand", bn: "বিক্রি আর খরচ হাতের টাকার সাথে মিলিয়ে দেয়" } },
    ],
  },
  {
    slug: "service",
    name: { en: "Service or repair centre", bn: "সার্ভিস সেন্টার" },
    ask: { en: "I run a service or repair centre", bn: "আমার সার্ভিস সেন্টার" },
    books: [
      { book: { en: "Intake book", bn: "জমা রাখার খাতা" }, soft: { en: "Whose item it is, what’s wrong with it and where the work stands", bn: "কার জিনিস, কী সমস্যা, কাজ কত দূর" } },
      { book: { en: "Parts ledger", bn: "পার্টসের খাতা" }, soft: { en: "Which part went into which job, and how many are left", bn: "কোন কাজে কোন পার্টস লাগলো, আর কয়টা আছে" } },
      { book: { en: "Bills and warranty", bn: "বিল আর ওয়ারেন্টি" }, soft: { en: "Finds the old bill and the warranty date in a second", bn: "পুরোনো বিল আর ওয়ারেন্টির তারিখ সাথে সাথে খুঁজে দেয়" } },
      { book: { en: "Customers’ numbers", bn: "কাস্টমারের নম্বর" }, soft: { en: "Sends the customer a message when the work is done", bn: "কাজ শেষ হলে কাস্টমারকে মেসেজ পাঠায়" } },
    ],
  },
  {
    slug: "transport",
    name: { en: "Transport", bn: "পরিবহন" },
    ask: { en: "I run a transport business", bn: "আমার পরিবহন ব্যবসা" },
    books: [
      { book: { en: "Trip book", bn: "ট্রিপের খাতা" }, soft: { en: "Where each vehicle went and what the trip earned", bn: "কোন গাড়ি কোথায় গেলো, কত ভাড়া পেলো" } },
      { book: { en: "Fuel and repairs", bn: "তেল আর মেরামত" }, soft: { en: "Costs for each vehicle, and its profit at the end of the month", bn: "প্রতিটা গাড়ির খরচ, আর মাস শেষে লাভ" } },
      { book: { en: "Drivers’ accounts", bn: "ড্রাইভারের হিসাব" }, soft: { en: "Advances, pay and food money in one place", bn: "অগ্রিম, বেতন আর খোরাকি এক জায়গায়" } },
      { book: { en: "Dates on papers", bn: "কাগজপত্রের তারিখ" }, soft: { en: "Reminds you before a fitness certificate or tax token runs out", bn: "ফিটনেস বা ট্যাক্স টোকেনের মেয়াদ শেষের আগে মনে করায়" } },
    ],
  },
  {
    slug: "office",
    name: { en: "Office or NGO", bn: "অফিস বা এনজিও" },
    ask: { en: "I need it for an office or NGO", bn: "আমার অফিস বা এনজিওর জন্য" },
    books: [
      { book: { en: "Attendance and leave", bn: "হাজিরা আর ছুটি" }, soft: { en: "Who came, who is on leave, and the salary sheet at the end of the month", bn: "কে এলো, কে ছুটিতে, আর মাস শেষে বেতনের শিট" } },
      { book: { en: "Expense vouchers", bn: "খরচের ভাউচার" }, soft: { en: "Who spent it and who approved it, with a photo of the paper", bn: "কে খরচ করলো, কে অনুমতি দিলো, কাগজের ছবিসহ" } },
      { book: { en: "Field reports", bn: "মাঠের রিপোর্ট" }, soft: { en: "Sent from a phone, seen in the office at once", bn: "ফোন থেকে পাঠালেই অফিসে দেখা যায়" } },
      { book: { en: "Filing cabinet", bn: "ফাইলের আলমারি" }, soft: { en: "Type a name or a date and find the paper", bn: "নাম বা তারিখ লিখলেই কাগজটা খুঁজে পান" } },
    ],
  },
  {
    slug: "ai",
    name: { en: "Your own AI tool", bn: "নিজস্ব AI টুল" },
    ask: { en: "I want our own AI tool", bn: "আমাদের নিজস্ব একটা AI টুল চাই" },
    books: [
      { book: { en: "Your documents", bn: "আপনার কাগজপত্র" }, soft: { en: "An assistant that answers questions from your own documents", bn: "আপনার নিজের কাগজপত্র থেকে প্রশ্নের উত্তর দেয় এমন সহকারী" } },
      { book: { en: "Filled-in forms", bn: "হাতে ভরা ফর্ম" }, soft: { en: "Reads the form and types the data in for you", bn: "ফর্ম পড়ে তথ্যগুলো নিজে থেকেই তুলে দেয়" } },
    ],
  },
];

/** The first line of the contact message for /contact?topic=project&kind=… (unknown kinds are ignored). */
export function kindLine(kind: unknown, lang: Lang): string | undefined {
  const found = typeof kind === "string" ? KINDS.find((k) => k.slug === kind) : undefined;
  return found && `${found.ask[lang]}${lang === "bn" ? "।" : "."}`;
}

// ───────────────────────────────────────────── how the work goes, and what the quote says

export const STEPS: { title: Text; text: Text }[] = [
  {
    title: { en: "Show us how you work", bn: "কীভাবে কাজ করেন দেখান" },
    text: { en: "What your team writes down by hand today, and what takes the most time.", bn: "আপনার টিম এখন হাতে কী কী লেখে, আর কোন কাজে সবচেয়ে বেশি সময় যায়।" },
  },
  {
    title: { en: "Get the cost and the time in writing", bn: "খরচ আর সময় লিখিত পান" },
    text: { en: "A quote before any work starts. Asking is free.", bn: "কাজ শুরুর আগেই কোটেশন। জিজ্ঞেস করতে টাকা লাগে না।" },
  },
  {
    title: { en: "Use it while we build it", bn: "বানানোর সময়ই ব্যবহার করে দেখুন" },
    text: { en: "We show you working software in small steps, so you can ask for changes early.", bn: "অল্প অল্প করে চালু সফটওয়্যার দেখাই, যাতে শুরুতেই বদল চাইতে পারেন।" },
  },
  {
    title: { en: "Close the old ledger", bn: "পুরোনো খাতা বন্ধ করুন" },
    text: { en: "We set it up, show your team how to use it, and fix problems afterwards.", bn: "আমরা সেটআপ করে দিই, টিমকে শিখিয়ে দিই, পরে সমস্যা হলে ঠিক করি।" },
  },
];

export const QUOTE: { label: Text; text: Text }[] = [
  { label: { en: "The work", bn: "কাজ" }, text: { en: "What exactly will be built", bn: "ঠিক কী কী বানানো হবে" } },
  { label: { en: "Price", bn: "দাম" }, text: { en: "The full price, agreed before we start", bn: "পুরো দাম, কাজ শুরুর আগেই ঠিক করা" } },
  { label: { en: "Steps", bn: "ধাপ" }, text: { en: "What you get at each step, and when", bn: "কোন ধাপে কী পাবেন, কবে পাবেন" } },
  { label: { en: "Advance", bn: "অগ্রিম" }, text: { en: "How much to pay first. All of it comes back if you cancel before work starts", bn: "শুরুতে কত দেবেন। কাজ শুরুর আগে বাতিল করলে পুরোটা ফেরত" } },
  { label: { en: "Ownership", bn: "মালিকানা" }, text: { en: "Who owns the software afterwards", bn: "কাজ শেষে সফটওয়্যারটা কার থাকবে" } },
  { label: { en: "Care plan", bn: "কেয়ার প্ল্যান" }, text: { en: "Only if you want it: monthly hosting, backups and fixes", bn: "চাইলে তবেই: প্রতি মাসে হোস্টিং, ব্যাকআপ আর মেরামত" } },
];

export const FAQ: { q: Text; a: Text; link?: { label: Text; href: string } }[] = [
  {
    q: { en: "How much will it cost?", bn: "খরচ কত হবে?" },
    a: {
      en: "It depends on what the software needs to do, so there’s no fixed price. Tell us about your work and we’ll send the cost and the time in writing. Asking is free.",
      bn: "সফটওয়্যারে কী কী লাগবে তার ওপর নির্ভর করে, তাই আগে থেকে ঠিক করা কোনো দাম নেই। আপনার কাজের কথা বলুন, খরচ আর সময় লিখে জানিয়ে দেব। জিজ্ঞেস করতে টাকা লাগে না।",
    },
  },
  {
    q: { en: "What if I want to stop halfway?", bn: "মাঝপথে কাজ থামাতে চাইলে?" },
    a: {
      en: "Before work starts, your whole advance is refunded. After that, you pay for the work done up to that day and we refund the rest.",
      bn: "কাজ শুরুর আগে হলে অগ্রিমের পুরো টাকা ফেরত। শুরুর পরে হলে সেদিন পর্যন্ত যতটুকু কাজ হয়েছে, শুধু তার টাকা দেবেন, বাকিটা ফেরত পাবেন।",
    },
    link: { label: { en: "Refund policy", bn: "টাকা ফেরতের নিয়ম" }, href: "/refund" },
  },
  {
    q: { en: "Who owns our data?", bn: "আমাদের তথ্য কার থাকবে?" },
    a: { en: "You do. You can take all of it out whenever you want.", bn: "আপনাদেরই। যখন খুশি পুরোটা নিয়ে যেতে পারবেন।" },
  },
  {
    q: { en: "Will my staff be able to use it?", bn: "আমার লোকজন কি চালাতে পারবে?" },
    a: {
      en: "It follows the way they already write things down, in Bangla or English, on a phone or a computer. We also show your team how to use it.",
      bn: "তারা এখন যেভাবে লেখে, সফটওয়্যারও সেই নিয়মেই চলে: বাংলা বা ইংরেজিতে, ফোনে বা কম্পিউটারে। আর টিমকে ব্যবহার আমরাই শিখিয়ে দিই।",
    },
  },
];
