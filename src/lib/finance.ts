// The words on /finance (src/components/pages/finance.tsx); the coin tray's are in money-tray.ts.
// Money planning for small businesses is a service we give now, and the software comes later: keep the two apart.
import type { Lang } from "@/lib/i18n-paths";
import type { Text } from "@/lib/money-tray";

export const FINANCE_INQUIRY_HREF = "/contact?topic=finance";

// ───────────────────────────────────────────── what people worry about, and what we do about it

export type Need = { slug: string; worry: Text; name: Text; gets: Text; ask: Text };

export const NEEDS: Need[] = [
  {
    slug: "cash-flow",
    worry: { en: "Sales are good, but there’s no money left at the end of the month.", bn: "বিক্রি ভালো, তবু মাস শেষে হাতে টাকা থাকে না।" },
    name: { en: "Money in and money out, planned", bn: "টাকা আসা-যাওয়ার পরিকল্পনা" },
    gets: {
      en: "A month-by-month sheet of what comes in and what goes out, a plan for bills and due dates, and a warning before money runs low.",
      bn: "কোন মাসে কত আসবে আর কত যাবে তার হিসাব, বিল আর পরিশোধের তারিখের পরিকল্পনা, আর টাকা কমে যাওয়ার আগেই সতর্কতা।",
    },
    ask: { en: "I’d like help planning the money that comes in and goes out.", bn: "টাকা আসা-যাওয়ার পরিকল্পনা করতে সাহায্য চাই।" },
  },
  {
    slug: "pricing",
    worry: { en: "I don’t know if my price leaves a profit.", bn: "যে দামে বেচি, তাতে লাভ থাকে কি না জানি না।" },
    name: { en: "Prices and costs, worked out", bn: "দাম আর খরচের হিসাব" },
    gets: {
      en: "What each item or service really costs you, the profit on each sale, and a review of your price list.",
      bn: "প্রতিটা পণ্য বা সেবায় আসলে কত খরচ হয়, প্রতি বিক্রিতে কত লাভ, আর আপনার দামের তালিকা যাচাই।",
    },
    ask: { en: "I’d like help working out my prices and costs.", bn: "দাম আর খরচের হিসাব করতে সাহায্য চাই।" },
  },
  {
    slug: "bookkeeping",
    worry: { en: "The accounts are all in my head, or in an old notebook.", bn: "হিসাব সব মাথায়, নয়তো পুরোনো একটা খাতায়।" },
    name: { en: "Books that are easy to keep", bn: "হিসাব রাখার সহজ ব্যবস্থা" },
    gets: {
      en: "Clear categories for your money, a monthly report you can read, and training for you and your staff. In a notebook, Excel or software.",
      bn: "কোন টাকা কোন খাতে তার পরিষ্কার ভাগ, সহজে বোঝা যায় এমন মাসিক রিপোর্ট, আর আপনার ও কর্মীদের প্রশিক্ষণ। খাতায়, এক্সেলে বা সফটওয়্যারে।",
    },
    ask: { en: "I’d like help setting up my bookkeeping.", bn: "হিসাব রাখার ব্যবস্থা করতে সাহায্য চাই।" },
  },
  {
    slug: "budget",
    worry: { en: "The bank wants a business plan, and I don’t have one.", bn: "ব্যাংক ব্যবসার পরিকল্পনা চায়, আমার কাছে নেই।" },
    name: { en: "A budget and a business plan", bn: "বাজেট আর ব্যবসার পরিকল্পনা" },
    gets: {
      en: "A forecast of your income and costs, when you’ll break even, and how you’ll pay the loan back, written the way banks want to see it.",
      bn: "আয় আর খরচের আগাম হিসাব, কবে থেকে লাভ শুরু হবে, আর লোন কীভাবে শোধ করবেন। ব্যাংক যেভাবে দেখতে চায়, সেভাবেই লেখা।",
    },
    ask: { en: "I’d like help with a budget and a business plan.", bn: "বাজেট আর ব্যবসার পরিকল্পনা বানাতে সাহায্য চাই।" },
  },
];

/** The first line of a message on /contact, when the visitor came from one of the worries (…&need=pricing). */
export function needLine(need: unknown, lang: Lang): string | undefined {
  return typeof need === "string" ? NEEDS.find((n) => n.slug === need)?.ask[lang] : undefined;
}

// ───────────────────────────────────────────── the bank

/** Papers banks in Bangladesh usually ask for with a small business loan (each bank's list differs). Ticks are kept by place: add new ones at the end. */
export const LOAN_PAPERS: Text[] = [
  { en: "Trade licence", bn: "ট্রেড লাইসেন্স" },
  { en: "TIN certificate (e-TIN)", bn: "টিআইএন সার্টিফিকেট (ই-টিআইএন)" },
  { en: "National ID of the owners", bn: "মালিকদের জাতীয় পরিচয়পত্র" },
  { en: "Bank statement for the last 6 to 12 months", bn: "গত ৬ থেকে ১২ মাসের ব্যাংক স্টেটমেন্ট" },
  { en: "A business plan with income and costs", bn: "আয় আর খরচসহ ব্যবসার পরিকল্পনা" },
  { en: "Guarantor details, and collateral papers if the bank asks", bn: "জামিনদারের তথ্য, আর ব্যাংক চাইলে জামানতের কাগজ" },
];

/** Bangladesh Bank pages we point people to (checked working on 2026-11-14; its complaint app left Google Play by 2026-12-26). */
export const BB_LINKS = {
  smePortal: "https://www.bb.org.bd/smespd_portal/index.html",
  complaintForm: "https://cmsform.bb.org.bd/apps/f?p=107",
  unclaimed: "https://www.bb.org.bd/en/index.php/services/bank_unclaimed_links",
  hotline: "16236",
};

// ───────────────────────────────────────────── software, and questions

/** Being planned. Not ready to use, so the page says "Coming soon". */
export const FINANCE_SOON: { name: Text; text: Text }[] = [
  {
    name: { en: "Bills and payments", bn: "বিল আর পেমেন্ট" },
    text: { en: "Send a bill and get paid by card, bKash or Nagad through SSLCommerz. Your money never sits with Futels.", bn: "গ্রাহককে বিল পাঠান, আর SSLCommerz দিয়ে কার্ড, বিকাশ বা নগদে টাকা নিন। আপনার টাকা কখনো Futels-এর কাছে জমা থাকবে না।" },
  },
  {
    name: { en: "Expenses and dues", bn: "খরচ আর বাকি" },
    text: { en: "Write down every expense and see who still owes you, with reminders when they’re late.", bn: "প্রতিটা খরচ লিখে রাখুন, কার কাছে কত পাওনা দেখুন, দেরি হলে মনে করিয়ে দেবে।" },
  },
  {
    name: { en: "Your month on one screen", bn: "মাসের হিসাব এক স্ক্রিনে" },
    text: { en: "Money in, money out and what’s left, updated as you go.", bn: "কত এলো, কত গেলো আর কত রইলো, সাথে সাথে আপডেট।" },
  },
];

export const FINANCE_FAQ: { q: Text; a: Text }[] = [
  {
    q: { en: "Does Futels give loans?", bn: "Futels কি লোন দেয়?" },
    a: { en: "No. We don’t lend money or hold anyone’s money. We help you plan and get the papers ready. Whether to give the loan is the bank’s decision.", bn: "না। আমরা লোন দিই না, কারও টাকা জমাও রাখি না। পরিকল্পনা করতে আর কাগজ গুছাতে সাহায্য করি। লোন দেবে কি না, সেটা ব্যাংকের সিদ্ধান্ত।" },
  },
  {
    q: { en: "What does a money plan cost?", bn: "টাকার পরিকল্পনা করাতে কত খরচ?" },
    a: { en: "It depends on the size of the business and the work it needs. We tell you the price before we start, and asking is free.", bn: "ব্যবসা কত বড় আর কতটা কাজ লাগবে, তার ওপর নির্ভর করে। কাজ শুরুর আগেই দাম জানিয়ে দিই, আর জিজ্ঞেস করতে টাকা লাগে না।" },
  },
  {
    q: { en: "What do I need to have ready?", bn: "কী কী তৈরি রাখতে হবে?" },
    a: { en: "Whatever you have: sales records, a list of your costs, bank statements, or just your notebook. We can start from a notebook.", bn: "যা আছে তা-ই: বিক্রির হিসাব, খরচের তালিকা, ব্যাংক স্টেটমেন্ট, বা শুধু আপনার খাতা। খাতা দিয়েও শুরু করা যায়।" },
  },
  {
    q: { en: "Do you give investment advice, or do tax returns?", bn: "বিনিয়োগের পরামর্শ বা আয়কর রিটার্নের কাজ করেন?" },
    a: { en: "No. We help you plan your business’s money and keep simple books. We don’t tell anyone where to invest, and for tax returns or audits you’ll need a licensed accountant or tax adviser.", bn: "না। আমরা ব্যবসার টাকার পরিকল্পনা আর সহজে হিসাব রাখার ব্যবস্থা করে দিই। কোথায় বিনিয়োগ করবেন তা বলি না, আর আয়কর রিটার্ন বা অডিটের জন্য লাইসেন্সধারী হিসাবরক্ষক বা কর পরামর্শক লাগবে।" },
  },
  {
    q: { en: "Are the calculators free?", bn: "উপরের হিসাবগুলো কি ফ্রি?" },
    a: { en: "Yes. Use them as often as you like. Nothing you type is sent or saved.", bn: "হ্যাঁ, যতবার খুশি ব্যবহার করুন। যা লেখেন, তা কোথাও পাঠানো বা রাখা হয় না।" },
  },
];
