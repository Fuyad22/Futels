// Futels help guides (page: /docs and /docs/<slug>, English: /en/docs…). One guide per product, plus "Start here".
//
// To add or change a guide, edit DOC_GUIDES. Nothing else needs to change: the index, the pages, the sitemap and
// the language links all read this list.
//  - Write each language on its own (never word-for-word): Bangla in everyday words, short sentences, "আপনি".
//  - Only describe what really works today. When something changes in a product, change its guide in the same commit,
//    and move `updated`.
//  - Text can hold links as [label](/path) or [label](https://…), and email addresses become mail links. Site paths
//    are switched to the reader's language automatically.

import { TRAINING_SHARING_LIVE } from "@/lib/ai-training";

export type Bilingual = { en: string; bn: string };

export type DocSection = {
  title: string;
  /** Paragraphs before the steps or list. */
  text?: string[];
  /** Numbered steps. */
  steps?: string[];
  /** A bulleted list. */
  list?: string[];
  /** Paragraphs after the steps or list. */
  after?: string[];
  /** Questions and answers. */
  faq?: [question: string, answer: string][];
};

export type DocGroup = "start" | "apps" | "services";

export type DocGuide = {
  slug: string;
  name: string;
  /** The product's icon in public/icons/products (without .svg), or "futels" for the company mark. */
  icon: string;
  group: DocGroup;
  /** One line for the index card and the search snippet. */
  summary: Bilingual;
  /** The page's search description. */
  description: Bilingual;
  /** The product itself. Paths are switched to the reader's language where a translation exists. */
  open?: { label: Bilingual; href: string };
  /** ISO date of the last real change. */
  updated: string;
  en: DocSection[];
  bn: DocSection[];
};

export const DOC_GROUPS: { id: DocGroup; title: Bilingual }[] = [
  { id: "start", title: { en: "Start here", bn: "শুরু এখান থেকে" } },
  { id: "apps", title: { en: "Apps and tools", bn: "অ্যাপ আর টুল" } },
  { id: "services", title: { en: "Services", bn: "সেবা" } },
];

const SUPPORT = "support@futels.tech";

export const DOC_GUIDES: DocGuide[] = [
  // ───────────────────────────────────────────── Start here
  {
    slug: "getting-started",
    name: "Futels",
    icon: "futels",
    group: "start",
    summary: {
      en: "Your Futels account, installing Android apps, updates, prices and how to get help.",
      bn: "Futels অ্যাকাউন্ট, অ্যান্ড্রয়েড অ্যাপ ইনস্টল, আপডেট, দাম আর সাহায্য পাওয়ার উপায়।",
    },
    description: {
      en: "How to start with Futels: when you need an account, how to install Futels Android apps from a file, how updates work, what costs money and how to reach us.",
      bn: "Futels দিয়ে শুরু করার নিয়ম: কখন অ্যাকাউন্ট লাগে, ফাইল থেকে অ্যান্ড্রয়েড অ্যাপ কীভাবে ইনস্টল করবেন, আপডেট কীভাবে হয়, কোনটায় টাকা লাগে আর আমাদের সাথে কীভাবে যোগাযোগ করবেন।",
    },
    open: { label: { en: "Open the Futels Store", bn: "Futels স্টোর খুলুন" }, href: "/store" },
    updated: "2026-12-23",
    en: [
      {
        title: "What Futels is",
        text: [
          "Futels Technology makes apps and online tools for everyday work in Bangladesh, and builds websites and software for businesses. Every app is listed in the [Futels Store](/store), with its price, what it runs on and how to get it.",
          "Most apps are free while they are in early access. An app marked “Early access” works, but is still being tested and improved, so you may find rough edges. Please tell us when you do.",
        ],
      },
      {
        title: "Do I need an account?",
        text: ["Many tools work without any account. You need a free Futels account only for some things:"],
        list: [
          "No account: Futels Climate, the Futels Security check, the web version of ফসলবন্ধু (Futels Agriculture), and the Futels Shield app itself.",
          "Account needed: using Futels AI, downloading Android app files from futels.com, running your school or centre on Futels Education, and following your projects with us.",
        ],
      },
      {
        title: "Create an account or log in",
        steps: [
          "Open [Create account](/signup).",
          "Sign up with your email address or your Google account, and follow the steps. You may be asked for a code sent to your email.",
          "Next time, use [Log in](/login). The same account works on futels.com and in Futels Education.",
        ],
      },
      {
        title: "Install an Android app from a file",
        text: [
          "Futels Android apps are not in the Play Store yet. You download the app file (an APK) from us and install it yourself. Your phone may warn you about apps from outside the Play Store: that is normal for any app installed this way.",
        ],
        steps: [
          "Open the app in the [Futels Store](/store) on your phone and tap Download (APK). Log in if you are asked to.",
          "When the download finishes, tap the file to open it.",
          "If your phone asks, allow your browser to install apps (on many phones this is called “Install unknown apps”), then go back.",
          "Tap Install, then Open.",
        ],
      },
      {
        title: "Updates",
        text: [
          "Some Futels apps have an Update button inside the app that checks for a new version. If an app doesn’t, download the newest file from the [Futels Store](/store) again and install it over the old one. Your data stays on the phone.",
        ],
      },
      {
        title: "Prices and payments",
        text: [
          "Free apps cost nothing. A paid app shows its price before you start, as a monthly subscription. Online payment isn’t switched on yet, so a paid app’s button sends us a request and we reply with the next steps.",
          "Our rules for cancelling and refunds are in the [refund policy](/refund). For services such as websites and custom software, you get a written quote before any work starts.",
        ],
      },
      {
        title: "Language",
        text: [
          "The site opens in Bangla. Use the English or বাংলা link at the top or the bottom of any page to switch. Every guide here is written in both languages.",
        ],
      },
      {
        title: "Get help",
        list: [
          `Email ${SUPPORT}. We reply within 3 working days.`,
          "Or send a message through the [contact form](/contact).",
          "Found a security hole in a Futels site or app? Please report it as described on our [Trust and security page](/trust#disclosure).",
        ],
      },
    ],
    bn: [
      {
        title: "Futels কী",
        text: [
          "Futels Technology বাংলাদেশের প্রতিদিনের কাজের জন্য অ্যাপ আর অনলাইন টুল বানায়, আর ব্যবসার জন্য ওয়েবসাইট ও সফটওয়্যার তৈরি করে। সব অ্যাপ আছে [Futels স্টোরে](/store): দাম কত, কোথায় চলে আর কীভাবে নেবেন, সব সেখানে লেখা।",
          "বেশির ভাগ অ্যাপ শুরুর সময়ে বিনামূল্যে। যে অ্যাপে “শুরুর সময়” লেখা, সেটা কাজ করে, তবে এখনো পরীক্ষা আর উন্নতি চলছে। কোথাও সমস্যা পেলে আমাদের জানাবেন।",
        ],
      },
      {
        title: "অ্যাকাউন্ট লাগবে কি?",
        text: ["অনেক টুল অ্যাকাউন্ট ছাড়াই চলে। ফ্রি Futels অ্যাকাউন্ট লাগে শুধু কয়েকটা কাজে:"],
        list: [
          "অ্যাকাউন্ট লাগে না: Futels Climate, Futels Security চেক, ফসলবন্ধুর (Futels Agriculture) ওয়েব সংস্করণ, আর Futels Shield অ্যাপ নিজে।",
          "অ্যাকাউন্ট লাগে: Futels AI ব্যবহার করতে, futels.com থেকে অ্যান্ড্রয়েড অ্যাপের ফাইল নামাতে, Futels Education-এ স্কুল বা সেন্টার চালাতে, আর আমাদের সাথে আপনার প্রজেক্টের খোঁজ রাখতে।",
        ],
      },
      {
        title: "অ্যাকাউন্ট খুলুন বা লগ ইন করুন",
        steps: [
          "[অ্যাকাউন্ট খুলুন](/signup) পাতায় যান।",
          "ইমেইল বা Google অ্যাকাউন্ট দিয়ে সাইন আপ করুন, তারপর ধাপগুলো মেনে চলুন। ইমেইলে একটা কোড পাঠিয়ে সেটা লিখতে বলতে পারে।",
          "পরের বার [লগ ইন](/login) করুন। একই অ্যাকাউন্ট futels.com আর Futels Education দুই জায়গাতেই চলে।",
        ],
      },
      {
        title: "ফাইল থেকে অ্যান্ড্রয়েড অ্যাপ ইনস্টল",
        text: [
          "Futels-এর অ্যান্ড্রয়েড অ্যাপ এখনো প্লে স্টোরে নেই। অ্যাপের ফাইলটা (APK) আমাদের সাইট থেকে নামিয়ে নিজেই ইনস্টল করবেন। প্লে স্টোরের বাইরের অ্যাপ বলে ফোন সতর্ক করতে পারে, এভাবে ইনস্টল করা যেকোনো অ্যাপেই এমন হয়।",
        ],
        steps: [
          "ফোনে [Futels স্টোর](/store) খুলে অ্যাপের “নামান (APK)” চাপুন। লগ ইন করতে বললে করে নিন।",
          "নামানো শেষ হলে ফাইলটায় চাপুন।",
          "ফোন অনুমতি চাইলে ব্রাউজারকে অ্যাপ ইনস্টলের অনুমতি দিন (অনেক ফোনে এর নাম “অজানা অ্যাপ ইনস্টল”), তারপর ফিরে আসুন।",
          "“ইনস্টল” চাপুন, তারপর “খুলুন”।",
        ],
      },
      {
        title: "আপডেট",
        text: [
          "কিছু Futels অ্যাপের ভেতরে “আপডেট” বোতাম আছে, সেটা নতুন সংস্করণ এসেছে কি না দেখে নেয়। যে অ্যাপে নেই, সেটার নতুন ফাইল [Futels স্টোর](/store) থেকে আবার নামিয়ে পুরোনোটার ওপরেই ইনস্টল করুন। ফোনে রাখা তথ্য মুছবে না।",
        ],
      },
      {
        title: "দাম আর টাকা দেওয়া",
        text: [
          "ফ্রি অ্যাপে কোনো টাকা লাগে না। টাকার অ্যাপের দাম শুরুতেই দেখানো থাকে, মাসিক সাবস্ক্রিপশন হিসেবে। অনলাইনে টাকা দেওয়ার ব্যবস্থা এখনো চালু হয়নি, তাই টাকার অ্যাপের বোতাম চাপলে আমাদের কাছে একটা অনুরোধ আসে, আর আমরা পরের ধাপ জানিয়ে দিই।",
          "বাতিল আর টাকা ফেরতের নিয়ম আছে [রিফান্ড নীতিতে](/refund)। ওয়েবসাইট বা নিজের মতো সফটওয়্যারের মতো সেবায় কাজ শুরুর আগেই লিখিত দাম পাবেন।",
        ],
      },
      {
        title: "ভাষা",
        text: [
          "সাইট বাংলায় খোলে। যেকোনো পাতার ওপরে বা নিচে English বা বাংলা লিংকে চাপলে ভাষা বদলে যায়। এখানের সব গাইড দুই ভাষাতেই আছে।",
        ],
      },
      {
        title: "সাহায্য পেতে",
        list: [
          `${SUPPORT}-এ ইমেইল করুন। ৩ কর্মদিবসের মধ্যে উত্তর দিই।`,
          "অথবা [যোগাযোগ ফর্মে](/contact) লিখুন।",
          "Futels-এর কোনো সাইট বা অ্যাপে নিরাপত্তার ফাঁক পেলে [বিশ্বাস ও নিরাপত্তা পাতায়](/trust#disclosure) লেখা নিয়মে আমাদের জানান।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Shield
  {
    slug: "futels-shield",
    name: "Futels Shield",
    icon: "futels-shield",
    group: "apps",
    summary: {
      en: "Check a message or link for scams, block calls from numbers you choose, and check your phone.",
      bn: "মেসেজ বা লিংক প্রতারণা কি না দেখুন, পছন্দের নম্বরের কল আটকান, আর ফোনটা চেক করুন।",
    },
    description: {
      en: "How to use Futels Shield on Android: install it, check SMS and links for scams, turn on call protection, block numbers, and run the phone checkup.",
      bn: "অ্যান্ড্রয়েডে Futels Shield ব্যবহারের নিয়ম: ইনস্টল, এসএমএস আর লিংক যাচাই, কল সুরক্ষা চালু, নম্বর আটকানো আর ফোন চেক।",
    },
    open: { label: { en: "Get Futels Shield", bn: "Futels Shield নিন" }, href: "/futels-shield" },
    updated: "2026-12-08",
    en: [
      {
        title: "What it does",
        text: [
          "Futels Shield is a free Android app that helps you spot scams. It tells you, in Bangla, whether a message or link looks safe, suspicious or dangerous, and why. It can hang up calls from numbers you block before they ring, and it checks your phone’s settings and apps for common risks.",
        ],
      },
      {
        title: "What you need",
        list: [
          "An Android phone with Android 7 or newer. Call protection needs Android 10 or newer.",
          "A free Futels account to download the file (the app itself needs no account).",
        ],
      },
      {
        title: "Install",
        steps: [
          "Open the [Futels Shield page](/futels-shield) on your phone and tap Download Futels Shield (APK).",
          "Open the file and install it. Allow it if your phone asks.",
          "Open the app.",
        ],
        after: [
          "If your phone says the app isn’t compatible, it is probably an older phone: use the “Version for older phones” link on the same page. The page also shows each file’s SHA-256 code, so you can check you have the real file.",
        ],
      },
      {
        title: "Check a message or a link",
        steps: [
          "Copy the suspicious SMS or link and paste it into the app. Or, in the message or browser app, tap Share and choose Futels Shield.",
          "Read the answer: safe, suspicious or dangerous, with the reasons it found.",
        ],
        after: [
          "It looks for the tricks scammers use most in Bangladesh: fake bKash and Nagad links, anyone asking for your PIN or OTP, “you have won a prize” messages and “I sent money to you by mistake” stories.",
        ],
      },
      {
        title: "Stop unwanted calls",
        steps: [
          "Go to the Call protection tab and tap Turn on. Allow what the phone asks for.",
          "Add the numbers scammers call you from.",
          "Choose whether those calls are hung up or only silenced. You can also block every number from one country in one go.",
        ],
        after: ["In this version, only numbers on your own list are blocked. The app can’t recognise unknown scam numbers by itself yet."],
      },
      {
        title: "Check your phone",
        text: [
          "One tap checks your screen lock and security updates, which apps can read your SMS, contacts or location, and risky apps, such as apps that can read your screen or that came from outside a store. Each problem has a button that takes you to the right setting to fix it.",
        ],
      },
      {
        title: "Your privacy",
        text: [
          "Futels Shield has no internet permission at all, so the messages, links and numbers you check can’t leave your phone. There is no account and there are no ads. Details are in the [Futels Shield privacy policy](/futels-shield/privacy).",
        ],
      },
      {
        title: "Questions",
        faq: [
          ["Can it catch every scam?", "No. It is a helper, not a guarantee, and it can sometimes be wrong. If you are not sure, check through the company’s official app or helpline, and never share your PIN or OTP with anyone."],
          ["Why does my phone warn me when I install it?", "Because the file comes directly from us, not the Play Store. That warning appears for every app installed from a file."],
          ["Does it cost anything?", "No. Futels Shield is free."],
        ],
      },
    ],
    bn: [
      {
        title: "অ্যাপটা কী করে",
        text: [
          "Futels Shield প্রতারণা চেনার একটা ফ্রি অ্যান্ড্রয়েড অ্যাপ। কোনো মেসেজ বা লিংক নিরাপদ, সন্দেহজনক নাকি বিপজ্জনক, তা বাংলায় কারণসহ বলে দেয়। আপনার আটকানো নম্বরের কল বাজার আগেই কেটে দিতে পারে, আর ফোনের সেটিং ও অ্যাপে সাধারণ ঝুঁকি আছে কি না দেখে দেয়।",
        ],
      },
      {
        title: "যা লাগবে",
        list: [
          "অ্যান্ড্রয়েড ৭ বা নতুন ফোন। কল সুরক্ষার জন্য অ্যান্ড্রয়েড ১০ বা নতুন লাগবে।",
          "ফাইল নামানোর জন্য একটা ফ্রি Futels অ্যাকাউন্ট (অ্যাপ চালাতে অ্যাকাউন্ট লাগে না)।",
        ],
      },
      {
        title: "ইনস্টল",
        steps: [
          "ফোনে [Futels Shield পাতা](/futels-shield) খুলে “Futels Shield নামান (APK)” চাপুন।",
          "ফাইলটা খুলে ইনস্টল করুন। ফোন অনুমতি চাইলে দিন।",
          "অ্যাপটা খুলুন।",
        ],
        after: [
          "ফোন “মিলছে না” দেখালে সম্ভবত ফোনটা পুরোনো। একই পাতার “পুরোনো ফোনের সংস্করণ” লিংক থেকে নামান। ফাইলটা আসল কি না মেলাতে চাইলে পাতায় প্রতিটা ফাইলের SHA-256 কোডও দেওয়া আছে।",
        ],
      },
      {
        title: "মেসেজ বা লিংক যাচাই",
        steps: [
          "সন্দেহজনক এসএমএস বা লিংক কপি করে অ্যাপে পেস্ট করুন। অথবা মেসেজ বা ব্রাউজার অ্যাপে “শেয়ার” চেপে Futels Shield বেছে নিন।",
          "উত্তর দেখুন: নিরাপদ, সন্দেহজনক নাকি বিপজ্জনক, সাথে কেন।",
        ],
        after: [
          "বাংলাদেশে প্রতারকেরা যেসব কৌশল বেশি খাটায়, অ্যাপ সেগুলো খোঁজে: ভুয়া বিকাশ বা নগদ লিংক, পিন বা ওটিপি চাওয়া, “আপনি পুরস্কার জিতেছেন” মেসেজ আর “ভুল করে আপনার নম্বরে টাকা চলে গেছে” গল্প।",
        ],
      },
      {
        title: "অচেনা কল আটকান",
        steps: [
          "“কল সুরক্ষা” ট্যাবে গিয়ে “চালু করুন” চাপুন। ফোন যা অনুমতি চায়, দিন।",
          "যে নম্বর থেকে প্রতারণার ফোন আসে, সেগুলো তালিকায় যোগ করুন।",
          "ওই কল কেটে যাবে নাকি শুধু নীরব থাকবে, বেছে নিন। চাইলে একটা দেশের সব নম্বর একবারে আটকাতে পারেন।",
        ],
        after: ["এই সংস্করণে শুধু আপনার তালিকার নম্বরই আটকায়। অচেনা প্রতারকের নম্বর অ্যাপ এখনো নিজে চিনতে পারে না।"],
      },
      {
        title: "ফোন চেক",
        text: [
          "এক চাপে দেখে নিন স্ক্রিন লক আর নিরাপত্তা আপডেট ঠিক আছে কি না, কোন অ্যাপ আপনার এসএমএস, কন্টাক্ট বা লোকেশন দেখতে পারে, আর ঝুঁকির অ্যাপ আছে কি না, যেমন যে অ্যাপ স্ক্রিন পড়তে পারে বা স্টোরের বাইরে থেকে এসেছে। প্রতিটা সমস্যার পাশে একটা বোতাম থাকে, চাপলে ঠিক করার সেটিংয়ে চলে যাবেন।",
        ],
      },
      {
        title: "আপনার গোপনীয়তা",
        text: [
          "Futels Shield-এর ইন্টারনেটের অনুমতিই নেই, তাই আপনি যে মেসেজ, লিংক বা নম্বর যাচাই করেন, তা ফোনের বাইরে যেতে পারে না। অ্যাকাউন্ট নেই, বিজ্ঞাপনও নেই। বিস্তারিত [Futels Shield-এর গোপনীয়তা নীতিতে](/futels-shield/privacy)।",
        ],
      },
      {
        title: "প্রশ্ন",
        faq: [
          ["সব প্রতারণা কি ধরতে পারে?", "না। এটা একটা সহায়ক, নিশ্চয়তা নয়, মাঝেমধ্যে ভুলও হতে পারে। নিশ্চিত না হলে প্রতিষ্ঠানের অফিসিয়াল অ্যাপ বা হেল্পলাইনে যাচাই করুন, আর পিন বা ওটিপি কখনো কাউকে দেবেন না।"],
          ["ইনস্টলের সময় ফোন সতর্ক করে কেন?", "কারণ ফাইলটা প্লে স্টোর থেকে না, সরাসরি আমাদের কাছ থেকে আসে। ফাইল থেকে ইনস্টল করা যেকোনো অ্যাপেই এই সতর্কতা দেখায়।"],
          ["টাকা লাগে?", "না, Futels Shield বিনামূল্যে।"],
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Agriculture (ফসলবন্ধু)
  {
    slug: "futels-agriculture",
    name: "ফসলবন্ধু · Futels Agriculture",
    icon: "futels-agriculture",
    group: "apps",
    summary: {
      en: "The Bangla farmer app: weather for your union or ward, a rice disease guide, a leaf photo check and a price notebook.",
      bn: "কৃষকের বাংলা অ্যাপ: ইউনিয়ন বা ওয়ার্ডের আবহাওয়া, ধানের রোগের গাইড, পাতার ছবি দেখে রোগ চেনা আর দামের খাতা।",
    },
    description: {
      en: "How to use ফসলবন্ধু (Futels Agriculture): open it in a browser or install it on Android, set your location for weather, use the rice disease guide and the leaf photo check, and keep a crop price notebook.",
      bn: "ফসলবন্ধু (Futels Agriculture) ব্যবহারের নিয়ম: ব্রাউজারে খোলা বা অ্যান্ড্রয়েডে ইনস্টল, আবহাওয়ার জন্য জায়গা ঠিক করা, ধানের রোগের গাইড আর পাতার ছবি দেখে রোগ চেনা, আর ফসলের দামের খাতা।",
    },
    open: { label: { en: "Open ফসলবন্ধু", bn: "ফসলবন্ধু খুলুন" }, href: "/futels-agriculture/app" },
    updated: "2026-12-23",
    en: [
      {
        title: "What it is",
        text: [
          "ফসলবন্ধু is Futels Agriculture’s free app for farmers, in Bangla. It shows the weather for your own area with farming tips, explains common rice diseases, can check a photo of a rice leaf, and keeps a notebook of the crop prices you hear.",
        ],
      },
      {
        title: "Open it",
        list: [
          "In any browser: open [ফসলবন্ধু](/futels-agriculture/app). Nothing to install and no account.",
          "On Android: download the app from the [Futels Store](/store) (you need a free Futels account to download it), then install it as described in [Start here](/docs/getting-started).",
        ],
      },
      {
        title: "Weather for your area",
        steps: [
          "The first time you open the app, the browser or phone asks for your location. Allow it, and the app finds your union or city ward by itself.",
          "You see the weather there for the coming days, with simple tips such as when to hold off spraying because rain is coming. It updates by itself while the app is open, and when you go somewhere else it changes to that place.",
          "If you don’t want to share your location, find your union in the list by its name, its upazila or its district. To change the place later, tap its name at the top.",
        ],
        after: [
          "To find your area’s name, your location is rounded to about 100 metres and sent to Futels. To get the forecast, it is rounded to about 1 kilometre and sent to the weather service. Only the place name and the 1-kilometre location are kept, on your phone.",
        ],
      },
      {
        title: "Rice disease guide",
        text: [
          "The রোগ (disease) tab describes common rice diseases: what the leaves look like, when the disease spreads and what you can do. It gives no medicine doses on purpose: for those, ask your upazila agriculture office, or call the Krishi call centre on 16123 (there is a button for it in the app).",
        ],
      },
      {
        title: "Check a leaf photo (web version)",
        steps: [
          "On the home screen or in the রোগ (disease) tab, tap the leaf photo card. Take or choose a clear photo of one rice leaf, close up, in daylight.",
          "The app shows a few diseases your leaf may have, each with the sign to look for. Compare them with your leaf and tap one to read its guide. The rest of the guide is listed underneath, because the real disease may not be among them.",
        ],
        after: [
          "The app does not name one disease. On photos from fields it has not seen, its first guess is right about a third of the time, and the right disease is among the few it shows more than half the time. Treat the list as a place to start, and ask an agriculture officer before you spend money on medicine. The photo is checked inside your browser and is never uploaded. The Android app doesn’t have the photo check yet.",
        ],
      },
      {
        title: "Market prices and your price notebook",
        text: [
          "The বাজারদর (prices) tab starts with the official market prices from the Department of Agricultural Marketing (dam.gov.bd), with the date they are for. The app fetches newer ones by itself.",
          "Below them is your own notebook: write down the price you were offered or heard for a crop, with the date and time, and compare over the weeks.",
        ],
      },
      {
        title: "Questions",
        faq: [
          ["Does it work without internet?", "The disease guide and your price notebook work offline once the app has opened. The weather and the market prices need internet to update. Until then the app shows the last ones it saved, and it tries again by itself."],
          ["The app can’t find my location.", "Check that location is turned on in the phone’s settings and allowed for the browser or the app. Indoors it can take longer, so try near a window. You can always choose your union or district from the list instead."],
          ["Who wrote the farming advice?", "Futels, from public agriculture guides. It is general advice: for your own field, your upazila agriculture office knows best."],
        ],
      },
    ],
    bn: [
      {
        title: "ফসলবন্ধু কী",
        text: [
          "ফসলবন্ধু হলো Futels Agriculture-এর কৃষকদের জন্য বাংলা ফ্রি অ্যাপ। এতে আপনার নিজের এলাকার আবহাওয়া আর চাষের পরামর্শ পাবেন, ধানের সাধারণ রোগ চিনতে পারবেন, ধানের পাতার ছবি দেখিয়ে রোগ যাচাই করতে পারবেন, আর বাজারে শোনা ফসলের দাম লিখে রাখতে পারবেন।",
        ],
      },
      {
        title: "কীভাবে খুলবেন",
        list: [
          "যেকোনো ব্রাউজারে: [ফসলবন্ধু](/futels-agriculture/app) খুলুন। কিছু ইনস্টল করতে হয় না, অ্যাকাউন্টও লাগে না।",
          "অ্যান্ড্রয়েডে: [Futels স্টোর](/store) থেকে অ্যাপ নামান (নামাতে ফ্রি Futels অ্যাকাউন্ট লাগে), তারপর [শুরু এখান থেকে](/docs/getting-started) গাইডে লেখা নিয়মে ইনস্টল করুন।",
        ],
      },
      {
        title: "আপনার এলাকার আবহাওয়া",
        steps: [
          "প্রথমবার অ্যাপ খুললে ব্রাউজার বা ফোন লোকেশনের অনুমতি চাইবে। অনুমতি দিন, অ্যাপ নিজেই আপনার ইউনিয়ন বা সিটির ওয়ার্ড খুঁজে নেবে।",
          "সেখানকার সামনের কয়েক দিনের আবহাওয়া দেখবেন, সাথে সহজ পরামর্শ, যেমন বৃষ্টি আসছে বলে আজ স্প্রে না করা। অ্যাপ খোলা থাকলে আবহাওয়া নিজে থেকেই নতুন হয়, আর আপনি অন্য জায়গায় গেলে সেখানকারটা দেখায়।",
          "লোকেশন দিতে না চাইলে তালিকায় ইউনিয়ন, উপজেলা বা জেলার নাম লিখে নিজের এলাকা খুঁজে নিন। পরে বদলাতে ওপরে জায়গার নামে চাপুন।",
        ],
        after: [
          "এলাকার নাম খুঁজতে আপনার অবস্থান প্রায় ১০০ মিটারে গোল করে Futels-এর কাছে পাঠানো হয়। পূর্বাভাস আনতে প্রায় ১ কিলোমিটারে গোল করে আবহাওয়া সেবার কাছে পাঠানো হয়। আপনার ফোনে শুধু জায়গার নাম আর ১ কিলোমিটারের অবস্থানটা থাকে।",
        ],
      },
      {
        title: "ধানের রোগের গাইড",
        text: [
          "“রোগ” ট্যাবে ধানের সাধারণ রোগগুলোর কথা আছে: পাতা দেখতে কেমন হয়, কখন ছড়ায় আর কী করতে পারেন। ইচ্ছা করেই ওষুধের মাত্রা দেওয়া নেই। সেটা জানতে উপজেলা কৃষি অফিসে যোগাযোগ করুন, অথবা কৃষি কল সেন্টারে ১৬১২৩ নম্বরে ফোন করুন (অ্যাপে এর বোতাম আছে)।",
        ],
      },
      {
        title: "পাতার ছবি দেখে রোগ চেনা (ওয়েব সংস্করণে)",
        steps: [
          "হোম পাতায় বা “রোগ” ট্যাবে পাতার ছবির কার্ডে চাপুন। দিনের আলোয় কাছ থেকে একটা ধানের পাতার পরিষ্কার ছবি তুলুন বা বেছে নিন।",
          "অ্যাপ কয়েকটি সম্ভাব্য রোগ দেখাবে, সাথে প্রতিটির চেনার লক্ষণ। নিজের পাতার সাথে মিলিয়ে দেখুন, আর যেটা মেলে তাতে চেপে পুরো গাইড পড়ুন। নিচে বাকি রোগগুলোও থাকে, কারণ আসল রোগটা তালিকায় না-ও থাকতে পারে।",
        ],
        after: [
          "অ্যাপ একটি রোগের নাম বলে দেয় না। নতুন খেতের ছবিতে প্রথম নামটা তিনবারে একবারের মতো ঠিক হয়, আর যে কয়টি দেখায় তার মধ্যে আসল রোগটা থাকে অর্ধেকের বেশি বার। তাই তালিকাটা শুধু খোঁজ শুরু করার জায়গা, ওষুধে টাকা খরচের আগে কৃষি কর্মকর্তার সাথে মিলিয়ে নিন। ছবিটা আপনার ব্রাউজারের ভেতরেই দেখা হয়, কোথাও আপলোড হয় না। অ্যান্ড্রয়েড অ্যাপে ছবি দেখে চেনার সুবিধা এখনো আসেনি।",
        ],
      },
      {
        title: "বাজারদর আর দামের খাতা",
        text: [
          "“বাজারদর” ট্যাবের শুরুতে কৃষি বিপণন অধিদপ্তরের (dam.gov.bd) সরকারি বাজারদর থাকে, কোন তারিখের দাম সেটাও লেখা থাকে। নতুন দাম এলে অ্যাপ নিজে থেকেই আনে।",
          "নিচে আপনার নিজের খাতা: কোন ফসলের কত দাম পেলেন বা শুনলেন, তারিখ আর সময়সহ লিখে রাখুন, সপ্তাহে সপ্তাহে মিলিয়ে দেখুন।",
        ],
      },
      {
        title: "প্রশ্ন",
        faq: [
          ["ইন্টারনেট ছাড়া চলে?", "একবার অ্যাপ খোলার পর রোগের গাইড আর দামের খাতা ইন্টারনেট ছাড়াই চলে। আবহাওয়া আর বাজারদর নতুন করে আনতে ইন্টারনেট লাগে। ততক্ষণ শেষ রাখা তথ্যটা দেখায়, আর নিজে থেকেই আবার চেষ্টা করে।"],
          ["অ্যাপ আমার অবস্থান খুঁজে পাচ্ছে না।", "ফোনের সেটিংয়ে লোকেশন চালু আছে কি না, আর ব্রাউজার বা অ্যাপকে অনুমতি দেওয়া আছে কি না দেখুন। ঘরের ভেতরে সময় বেশি লাগে, জানালার কাছে গিয়ে চেষ্টা করুন। চাইলে তালিকা থেকে ইউনিয়ন বা জেলাও বেছে নিতে পারেন।"],
          ["চাষের পরামর্শ কে লিখেছে?", "Futels, সরকারি ও প্রকাশ্য কৃষি গাইড দেখে। এগুলো সাধারণ পরামর্শ: আপনার নিজের জমির জন্য উপজেলা কৃষি অফিসই সবচেয়ে ভালো বলতে পারবে।"],
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Climate
  {
    slug: "futels-climate",
    name: "Futels Climate",
    icon: "futels-climate",
    group: "apps",
    summary: {
      en: "Your own union’s weather, updating by itself, and all 64 districts on one map, with warnings on your phone.",
      bn: "আপনার নিজের ইউনিয়নের আবহাওয়া, নিজে থেকেই আপডেট হয়; সাথে ৬৪ জেলার ম্যাপ আর ফোনে সতর্কতা।",
    },
    description: {
      en: "How to use Futels Climate: see your own union’s weather by location or from the list, read the district map, air quality and climate since 1981, turn on warning notifications, and add the Android widget.",
      bn: "Futels Climate ব্যবহারের নিয়ম: লোকেশন দিয়ে বা তালিকা থেকে নিজের ইউনিয়নের আবহাওয়া দেখা, জেলার ম্যাপ, বাতাসের মান আর ১৯৮১ থেকে জলবায়ু পড়া, সতর্কতার নোটিফিকেশন চালু করা, আর অ্যান্ড্রয়েড উইজেট বসানো।",
    },
    open: { label: { en: "Open Futels Climate", bn: "Futels Climate খুলুন" }, href: "/futels-climate" },
    updated: "2026-12-23",
    en: [
      {
        title: "What it shows",
        text: [
          "[Futels Climate](/futels-climate) shows the weather of your own union, paurashava or city area, right now and for the next 7 days, and all 64 districts of Bangladesh on one map. For each district there is also its air quality and its climate: what a normal year is like there, and how much it has warmed since 1981. It is free and needs no account.",
          "It updates by itself. While the page is open, the numbers for right now move every minute and a new forecast comes in every few minutes, so there is no need to reload.",
        ],
      },
      {
        title: "Your own union",
        steps: [
          "When you open the page, your browser asks whether it may use your location. Allow it, and your own union’s weather shows by itself, also when you travel.",
          "If you would rather not, tap the place’s name at the top, type your union, upazila or district in Bangla or English, and choose it. You can also open a district and look through its list.",
          "If location was blocked earlier, tap the icon next to the web address and allow location for Futels. Then tap the place’s name and Use my location.",
        ],
        after: [
          "The forecast is worked out in squares about 10 km wide and then corrected for how high the ground is, so neighbouring unions on flat land often show the same numbers. Your location is rounded to about 100 m, used only to find your union, and not kept by Futels: see the [privacy policy](/privacy#climate-location).",
        ],
      },
      {
        title: "Read the map",
        text: ["Use the buttons above the map to choose what it is coloured by:"],
        list: [
          "Day’s high and Night’s low: the hottest and coldest temperature forecast for the day.",
          "Rain: how much rain is expected.",
          "Right now: the temperature at this hour.",
          "Against normal: how much warmer or cooler this week is than usual for the time of year.",
          "Air: the day’s fine dust (PM2.5) level, from Good to Hazardous.",
        ],
      },
      {
        title: "One district in detail",
        steps: [
          "Tap a district on the map, or find it in the table of all 64 districts further down (there is a search box). The Back button takes you to your own place again.",
          "The sky at the top shows its weather right now, with one line of advice. It changes with the weather and the time of day: sun, clouds, fog, rain, thunder, or the moon and stars at night. The round button in the corner stops the movement.",
          "Below it are the next 7 days and the air quality. Tap a day to see that day’s weather at the top; tap Back to right now to return.",
          "Scroll down to its climate: this week against normal, the year month by month (1991–2020 averages) and a stripe for every year since 1981.",
        ],
      },
      {
        title: "Alerts",
        text: [
          "A district gets an alert when the forecast reaches one of Futels’ own levels: a high of 36 °C or more, a low of 10 °C or less, 50 mm of rain or more in a day, or wind of 40 km/h or more. These are not official warnings: for cyclones, floods and heatwaves, follow the Bangladesh Meteorological Department.",
        ],
      },
      {
        title: "Warnings as notifications",
        steps: [
          "On the Futels Climate page, find Get warnings as notifications and choose your district.",
          "Tap Turn on notifications and allow notifications when the browser asks.",
          "That’s it. When your district is forecast to have strong heat, a cold night, heavy rain, strong wind or very unhealthy air in the next 3 days, you get a notification, at most once a day, around 7 am.",
        ],
        after: [
          "To stop them, come back to the same box and tap Turn off. It works in Chrome on Android, and in Chrome, Edge or Firefox on a computer. If it says notifications are blocked, tap the icon next to the web address, allow notifications for Futels, and try again.",
        ],
      },
      {
        title: "The Android widget",
        steps: [
          "Download Futels Climate for Android from the [Futels Climate page](/futels-climate) or the [Store](/store), and open it.",
          "Allow location while using the app. It finds your union by itself; you can also choose a place from the list.",
          "Tap Add the widget, or press and hold an empty spot on your home screen and look under Widgets.",
          "To let the widget find your place by itself when you travel, tap Allow in the app and choose Allow all the time. Without that, open the app or tap the round arrow on the widget to find your place again.",
        ],
        after: [
          "While you use your phone, the widget moves with the clock every minute and gets new numbers every few minutes. If it stands still, your phone is probably stopping it to save battery: open the phone’s settings for Futels Climate, go to Battery and choose Unrestricted.",
        ],
      },
      {
        title: "Where the data comes from",
        list: [
          "Forecast: MET Norway, Norway’s national weather service, for each union, paurashava, city area and district town.",
          "Air quality: the Copernicus Atmosphere Monitoring Service (CAMS) forecast, shown in the US EPA’s levels.",
          "Climate: CRU TS 4.09 from the University of East Anglia and the Met Office, built from weather-station records.",
        ],
        after: [
          "The map, the table, air quality, warnings and climate are for each district’s town; villages far from it, hills and the coast can differ. Next to busy roads, brick kilns or building sites the air can be much worse than the forecast.",
        ],
      },
    ],
    bn: [
      {
        title: "কী দেখায়",
        text: [
          "[Futels Climate](/futels-climate) দেখায় আপনার নিজের ইউনিয়ন, পৌরসভা বা শহরের এলাকার এখনকার আবহাওয়া আর সামনের ৭ দিন, আর এক ম্যাপে বাংলাদেশের ৬৪ জেলা। প্রতিটি জেলার বাতাসের মান আর জলবায়ুও আছে: সেখানে স্বাভাবিক বছর কেমন, আর ১৯৮১ থেকে কতটা গরম বেড়েছে। ফ্রি, অ্যাকাউন্ট লাগে না।",
          "এটা নিজে থেকেই আপডেট হয়। পাতাটা খোলা থাকলে এখনকার হিসাব প্রতি মিনিটে বদলায়, আর কয়েক মিনিট পর পর নতুন পূর্বাভাস আসে, তাই বারবার রিলোড করতে হয় না।",
        ],
      },
      {
        title: "আপনার নিজের ইউনিয়ন",
        steps: [
          "পাতাটা খুললে ব্রাউজার জানতে চাইবে আপনার লোকেশন দেখা যাবে কি না। অনুমতি দিলে আপনার ইউনিয়নের আবহাওয়া নিজে থেকেই দেখাবে, অন্য কোথাও গেলেও।",
          "অনুমতি দিতে না চাইলে ওপরে জায়গার নামে চাপ দিন, বাংলা বা ইংরেজিতে ইউনিয়ন, উপজেলা বা জেলার নাম লিখে বেছে নিন। চাইলে কোনো জেলা খুলে তার তালিকা থেকেও বেছে নিতে পারেন।",
          "আগে লোকেশন আটকে দিয়ে থাকলে ওয়েব ঠিকানার পাশের চিহ্নে চেপে Futels-এর জন্য লোকেশন চালু করুন। তারপর জায়গার নামে চেপে “আমার লোকেশন ব্যবহার করুন” চাপুন।",
        ],
        after: [
          "পূর্বাভাস বানানো হয় প্রায় ১০ কিমি চওড়া ঘর ধরে, তারপর মাটি কতটা উঁচু, তা ধরে ঠিক করা হয়। তাই সমতলে পাশাপাশি ইউনিয়নে প্রায়ই একই হিসাব দেখাবে। আপনার লোকেশন প্রায় ১০০ মিটারে গোল করে শুধু ইউনিয়ন চেনার কাজে লাগে, Futels তা রেখে দেয় না: দেখুন [গোপনীয়তা নীতি](/privacy#climate-location)।",
        ],
      },
      {
        title: "ম্যাপ পড়ার নিয়ম",
        text: ["ম্যাপের ওপরের বোতাম দিয়ে বেছে নিন ম্যাপে কী দেখাবে:"],
        list: [
          "দিনের গরম আর রাতের শীত: দিনের সবচেয়ে বেশি আর সবচেয়ে কম তাপমাত্রার পূর্বাভাস।",
          "বৃষ্টি: কতটা বৃষ্টি হতে পারে।",
          "এখন: এই ঘণ্টার তাপমাত্রা।",
          "স্বাভাবিকের তুলনায়: বছরের এই সময়ে যেমন থাকে, এই সপ্তাহ তার চেয়ে কতটা গরম বা ঠান্ডা।",
          "বাতাস: দিনের সূক্ষ্ম ধুলোর (PM2.5) মাত্রা, “ভালো” থেকে “বিপজ্জনক” পর্যন্ত।",
        ],
      },
      {
        title: "একটা জেলা খুঁটিয়ে দেখুন",
        steps: [
          "ম্যাপে জেলাটায় চাপুন, অথবা নিচে ৬৪ জেলার তালিকায় খুঁজে নিন (খোঁজার ঘর আছে)। ফেরার বোতাম চাপলে আবার আপনার নিজের জায়গা দেখাবে।",
          "ওপরের আকাশে দেখাবে এখনকার আবহাওয়া, সাথে এক লাইনের পরামর্শ। আবহাওয়া আর সময় বুঝে আকাশটা বদলায়: রোদ, মেঘ, কুয়াশা, বৃষ্টি, বজ্রপাত, আর রাতে চাঁদ-তারা। কোনার গোল বোতামে চাপ দিলে নড়াচড়া থেমে যাবে।",
          "তার নিচে সামনের ৭ দিন আর বাতাসের মান। কোনো দিনে চাপ দিলে ওপরে সেই দিনের আবহাওয়া দেখাবে; “এখনকার আবহাওয়া দেখুন” চাপলে আবার এখনকার অবস্থায় ফিরবে।",
          "নিচে নামলে জেলার জলবায়ু: এই সপ্তাহ স্বাভাবিকের তুলনায় কেমন, মাসে মাসে বছরটা কেমন (১৯৯১–২০২০ সালের গড়), আর ১৯৮১ থেকে প্রতি বছরের একটা করে রঙের দাগ।",
        ],
      },
      {
        title: "সতর্কতা",
        text: [
          "পূর্বাভাস Futels-এর নিজের কোনো মাত্রা ছুঁলে জেলায় সতর্কতা দেখায়: দিনের তাপমাত্রা ৩৬ °সে বা বেশি, রাতের তাপমাত্রা ১০ °সে বা কম, এক দিনে ৫০ মিমি বা বেশি বৃষ্টি, অথবা ঘণ্টায় ৪০ কিমি বা বেশি বাতাস। এগুলো সরকারি সতর্কতা নয়: ঘূর্ণিঝড়, বন্যা বা তাপপ্রবাহের জন্য বাংলাদেশ আবহাওয়া অধিদপ্তরের খবর মেনে চলুন।",
        ],
      },
      {
        title: "নোটিফিকেশনে সতর্কতা",
        steps: [
          "Futels Climate পাতায় “সতর্কতা নোটিফিকেশনে পান” অংশে আপনার জেলা বেছে নিন।",
          "“নোটিফিকেশন চালু করুন” চাপুন, ব্রাউজার অনুমতি চাইলে দিন।",
          "ব্যস। সামনের ৩ দিনে আপনার জেলায় কড়া গরম, ঠান্ডা রাত, ভারী বৃষ্টি, জোরালো বাতাস বা খুব অস্বাস্থ্যকর বাতাসের পূর্বাভাস থাকলে নোটিফিকেশন আসবে, দিনে বড়জোর একবার, সকাল ৭টার দিকে।",
        ],
        after: [
          "বন্ধ করতে একই জায়গায় এসে “বন্ধ করুন” চাপুন। অ্যান্ড্রয়েডে Chrome-এ, আর কম্পিউটারে Chrome, Edge বা Firefox-এ চলে। নোটিফিকেশন আটকানো দেখালে ওয়েব ঠিকানার পাশের চিহ্নে চেপে Futels-এর নোটিফিকেশন চালু করুন, তারপর আবার চেষ্টা করুন।",
        ],
      },
      {
        title: "অ্যান্ড্রয়েড উইজেট",
        steps: [
          "[Futels Climate পাতা](/futels-climate) বা [স্টোর](/store) থেকে অ্যান্ড্রয়েডের Futels Climate নামিয়ে খুলুন।",
          "অ্যাপ ব্যবহারের সময় লোকেশনের অনুমতি দিন, আপনার ইউনিয়ন নিজেই খুঁজে নেবে। চাইলে তালিকা থেকেও জায়গা বেছে নিতে পারেন।",
          "“উইজেট বসান” চাপুন, অথবা হোম স্ক্রিনের খালি জায়গা চেপে ধরে Widgets-এ খুঁজে নিন।",
          "অন্য কোথাও গেলে উইজেট যেন নিজেই জায়গা চিনে নেয়, সে জন্য অ্যাপে “অনুমতি দিন” চেপে Allow all the time বেছে নিন। তা না দিলে অ্যাপ খুললে বা উইজেটের গোল তীরে চাপ দিলে জায়গা আবার খুঁজে নেয়।",
        ],
        after: [
          "ফোন ব্যবহারের সময় উইজেট প্রতি মিনিটে ঘড়ির সাথে বদলায়, আর কয়েক মিনিট পর পর নতুন হিসাব আনে। এক জায়গায় আটকে থাকলে সম্ভবত ফোনই ব্যাটারি বাঁচাতে উইজেট থামিয়ে রাখছে: ফোনের সেটিংসে Futels Climate-এর Battery-তে গিয়ে Unrestricted বেছে নিন।",
        ],
      },
      {
        title: "তথ্য কোথা থেকে আসে",
        list: [
          "পূর্বাভাস: নরওয়ের জাতীয় আবহাওয়া সেবা MET Norway, প্রতিটি ইউনিয়ন, পৌরসভা, শহরের এলাকা আর জেলা শহরের জন্য।",
          "বাতাসের মান: Copernicus Atmosphere Monitoring Service (CAMS)-এর পূর্বাভাস, যুক্তরাষ্ট্রের EPA-র মাত্রায় দেখানো।",
          "জলবায়ু: University of East Anglia আর Met Office-এর CRU TS 4.09, আবহাওয়া কেন্দ্রের রেকর্ড থেকে বানানো।",
        ],
        after: [
          "ম্যাপ, তালিকা, বাতাসের মান, সতর্কতা আর জলবায়ু প্রতিটি জেলা শহরের। শহর থেকে দূরের গ্রাম, পাহাড় আর উপকূলে আলাদা হতে পারে। ব্যস্ত রাস্তা, ইটভাটা বা নির্মাণের জায়গার পাশে বাতাস পূর্বাভাসের চেয়ে অনেক খারাপ হতে পারে।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels AI
  {
    slug: "futels-ai",
    name: "Futels AI",
    icon: "futels-ai",
    group: "apps",
    summary: {
      en: "Chat, a writing helper, client chat to to-do list, and exam questions, in Bangla and English.",
      bn: "চ্যাট, লেখার সহকারী, ক্লায়েন্টের কথা থেকে কাজের তালিকা আর পরীক্ষার প্রশ্ন, বাংলা ও ইংরেজিতে।",
    },
    description: {
      en: "How to use Futels AI: chat in Bangla or English, write business messages, turn client feedback into a to-do list, make exam questions, choose an AI model, and what happens to what you type.",
      bn: "Futels AI ব্যবহারের নিয়ম: বাংলা বা ইংরেজিতে চ্যাট, ব্যবসার লেখা, ক্লায়েন্টের মতামত থেকে কাজের তালিকা, পরীক্ষার প্রশ্ন বানানো, AI মডেল বাছাই, আর আপনার লেখা কোথায় যায়।",
    },
    open: { label: { en: "Open Futels AI", bn: "Futels AI খুলুন" }, href: "/futels-ai" },
    updated: "2026-12-23",
    en: [
      {
        title: "What it is",
        text: [
          "[Futels AI](/futels-ai) is a set of small AI helpers for everyday work. It runs in your browser and works in Bangla and English. It is free while in early access. To send a message you sign in with a free Futels account, and you must be 18 or over.",
        ],
      },
      {
        title: "The tools",
        list: [
          "Chat: ask anything and keep talking. You can stop an answer, copy it or ask for a new one.",
          "Writer: write a business message, post or letter. Choose the format, tone and language, try an example, and step back to earlier versions.",
          "Feedback to to-do: paste a long client chat or a list of comments and get a clear to-do list.",
          "Exam questions: paste a lesson or name a topic and get multiple-choice questions with answers, ready to print.",
        ],
      },
      {
        title: "Choose a model",
        text: [
          "The menu at the top lets you choose which AI model answers. If the one you chose is busy or unavailable, another one answers instead, and the tool tells you which. On Auto, Futels AI chooses for you.",
        ],
      },
      {
        title: "Tips for good answers",
        list: [
          "Say who it is for and how long it should be: “a polite reply to a customer, 3 sentences, in Bangla”.",
          "Paste the real text you are working from rather than describing it.",
          "If the answer isn’t right, say what to change instead of starting again.",
        ],
      },
      {
        title: "What happens to what you type",
        text: [
          "To make an answer, what you type goes to the company that runs the model: Google (Gemini) or NVIDIA (Nemotron). They may keep it for a while and use it to improve their services. Your chat history is saved only in this browser, not on our servers: clearing the browser’s data removes it. More in the [privacy policy](/privacy#futels-ai).",
          "Don’t paste passwords, bank details or other people’s private information. AI can be confidently wrong, so check facts, figures and exam answers before you use them.",
        ],
      },
      {
        title: "Questions",
        faq: [
          ["It says I’ve reached the limit.", "To keep the service free for everyone, there is a daily limit for each person and an hourly one for each internet connection. The message tells you when you can send again."],
          ...(TRAINING_SHARING_LIVE ? [["What is “Help train Futels AI”?", "A switch in Settings > Data controls. If you turn it on, the messages you write in Chat help train our own AI model. It is off unless you say yes, Futels AI works the same either way, and turning it off deletes what you shared. More in the [privacy policy](/privacy#futels-ai)."] as [string, string]] : []),
          ["Can I use it on my phone?", "Yes. It works in any modern phone browser."],
        ],
      },
    ],
    bn: [
      {
        title: "Futels AI কী",
        text: [
          "[Futels AI](/futels-ai) হলো প্রতিদিনের কাজের জন্য কয়েকটা ছোট AI সহকারী। ব্রাউজারেই চলে, বাংলা আর ইংরেজি দুটোই বোঝে। শুরুর সময়ে বিনামূল্যে। মেসেজ পাঠাতে ফ্রি Futels অ্যাকাউন্টে সাইন ইন করতে হয়, আর বয়স হতে হবে ১৮ বা তার বেশি।",
        ],
      },
      {
        title: "যে টুলগুলো আছে",
        list: [
          "চ্যাট: যা খুশি জিজ্ঞেস করুন, কথা চালিয়ে যান। উত্তর মাঝপথে থামাতে, কপি করতে বা নতুন করে চাইতে পারেন।",
          "লেখক: ব্যবসার মেসেজ, পোস্ট বা চিঠি লিখিয়ে নিন। ধরন, সুর আর ভাষা বেছে নিন, উদাহরণ দেখুন, আগের সংস্করণে ফিরে যান।",
          "মতামত থেকে কাজের তালিকা: ক্লায়েন্টের লম্বা চ্যাট বা মন্তব্য পেস্ট করুন, গোছানো কাজের তালিকা পাবেন।",
          "পরীক্ষার প্রশ্ন: পাঠ পেস্ট করুন বা বিষয়ের নাম লিখুন, উত্তরসহ বহুনির্বাচনী প্রশ্ন পাবেন, প্রিন্ট করার মতো।",
        ],
      },
      {
        title: "মডেল বাছাই",
        text: [
          "ওপরের মেনু থেকে বেছে নিন কোন AI মডেল উত্তর দেবে। বেছে নেওয়া মডেল ব্যস্ত বা বন্ধ থাকলে অন্য একটা উত্তর দেয়, আর টুল জানিয়ে দেয় কোনটা দিল। Auto রাখলে মডেল বেছে নেয় Futels AI।",
        ],
      },
      {
        title: "ভালো উত্তর পাওয়ার উপায়",
        list: [
          "কার জন্য আর কত বড় চান, বলে দিন: “গ্রাহককে ভদ্র উত্তর, ৩ লাইনে, বাংলায়”।",
          "যে লেখা নিয়ে কাজ করছেন, বর্ণনা না দিয়ে সেটাই পেস্ট করুন।",
          "উত্তর মনমতো না হলে নতুন করে শুরু না করে বলুন কী বদলাতে হবে।",
        ],
      },
      {
        title: "আপনার লেখা কোথায় যায়",
        text: [
          "উত্তর বানাতে আপনার লেখা যায় মডেলের কোম্পানির কাছে: Google (Gemini) বা NVIDIA (Nemotron)। তারা সেটা কিছুদিন রাখতে পারে, নিজেদের সেবা ভালো করতেও কাজে লাগাতে পারে। চ্যাটের ইতিহাস শুধু এই ব্রাউজারেই থাকে, আমাদের সার্ভারে না। ব্রাউজারের ডেটা মুছলে সেটাও মুছে যায়। আরও জানতে [গোপনীয়তা নীতি](/privacy#futels-ai) দেখুন।",
          "পাসওয়ার্ড, ব্যাংকের তথ্য বা অন্যের ব্যক্তিগত তথ্য পেস্ট করবেন না। AI আত্মবিশ্বাস নিয়েও ভুল বলতে পারে, তাই তথ্য, হিসাব আর পরীক্ষার উত্তর ব্যবহারের আগে মিলিয়ে নিন।",
        ],
      },
      {
        title: "প্রশ্ন",
        faq: [
          ["সীমা শেষ দেখাচ্ছে কেন?", "সেবাটা যেন সবাই ফ্রিতে পায়, সেজন্য দিনে একজন কতগুলো, আর ঘণ্টায় একটা ইন্টারনেট সংযোগ থেকে কতগুলো অনুরোধ পাঠানো যাবে, তার সীমা আছে। আবার কখন পাঠাতে পারবেন, মেসেজেই লেখা থাকে।"],
          ...(TRAINING_SHARING_LIVE ? [["“Futels AI-কে শেখান” কী?", "এটা Settings > Data controls-এর একটা সুইচ। চালু করলে চ্যাটে আপনার লেখা মেসেজ দিয়ে আমরা নিজেদের AI মডেল শেখাই। আপনি হ্যাঁ না বললে এটা বন্ধই থাকে, না বললেও Futels AI একইভাবে চলে, আর বন্ধ করলে শেয়ার করা সব মুছে যায়। আরও জানতে [গোপনীয়তা নীতি](/privacy#futels-ai) দেখুন।"] as [string, string]] : []),
          ["ফোনে চলে?", "হ্যাঁ, যেকোনো আধুনিক ফোনের ব্রাউজারে চলে।"],
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Education
  {
    slug: "futels-education",
    name: "Futels Education",
    icon: "futels-education",
    group: "apps",
    summary: {
      en: "Run a school, madrasa, tuition or coaching centre: classes, attendance, fees and receipts, results and guardian reports.",
      bn: "স্কুল, মাদ্রাসা, টিউশন বা কোচিং চালান: ক্লাস, হাজিরা, বেতন ও রসিদ, পরীক্ষার ফল আর অভিভাবকের রিপোর্ট।",
    },
    description: {
      en: "How to use Futels Education: set up your centre, add classes and students, take attendance, collect fees and print receipts, enter exam results, share guardian reports and add staff.",
      bn: "Futels Education ব্যবহারের নিয়ম: সেন্টার চালু, ক্লাস আর শিক্ষার্থী যোগ, হাজিরা, বেতন তোলা ও রসিদ প্রিন্ট, পরীক্ষার ফল, অভিভাবকের রিপোর্ট আর স্টাফ যোগ।",
    },
    open: { label: { en: "Open Futels Education", bn: "Futels Education খুলুন" }, href: "/futels-education" },
    updated: "2026-12-08",
    en: [
      {
        title: "Who it is for",
        text: [
          "[Futels Education](/futels-education) is for schools, madrasas, private tutors and coaching centres. It keeps classes, attendance, monthly fees, receipts and exam results in one place, on any phone or computer, instead of registers and spreadsheets. Guardians see reports in Bangla without an app. It also has free online courses in Bangla.",
        ],
      },
      {
        title: "Set up your centre",
        steps: [
          "Open [Futels Education](/futels-education) and tap Set up your centre.",
          "Log in with your Futels account, or create one (see [Start here](/docs/getting-started)).",
          "Type your centre’s name and details. You are now its owner.",
        ],
        after: [
          "If a banner says you are looking at sample data, the app is in demo mode: you can try everything, but nothing is saved.",
        ],
      },
      {
        title: "Classes and students",
        list: [
          "Add a class with its days, time and monthly fee.",
          "Add students one by one, or paste a whole list at once. Keep each guardian’s mobile number.",
          "A student can have their own fee (or a free place), move to another class, or leave and rejoin later.",
        ],
      },
      {
        title: "Attendance",
        steps: [
          "Open a class and tap Attendance. Everyone starts as present.",
          "Tap only the students who are absent or late.",
          "Save. To tell absent students’ guardians, tap the SMS button: your phone’s own SMS app opens with the message ready, at your normal SMS rate.",
        ],
      },
      {
        title: "Fees, receipts and money",
        list: [
          "See at a glance who has paid this month and who still owes, including old dues.",
          "Take a payment by cash, bKash, Nagad, Rocket or bank. Each payment gets a numbered receipt that you can print.",
          "Add one-off fees such as admission, exam or book fees.",
          "Made a mistake? The owner can cancel a receipt. It stays in the records, marked cancelled, and is never deleted.",
          "Write down expenses and print a monthly report of money in and out.",
        ],
      },
      {
        title: "Exam results",
        text: [
          "Create an exam and type each student’s marks once. Ranks, percentages and SSC/HSC-style grades are worked out for you.",
        ],
      },
      {
        title: "Guardian reports",
        text: [
          "Every student has their own private link that shows their fees, attendance and results in Bangla. Send it to the guardian: they don’t need an app or a login. You can make a new link or turn it off at any time.",
        ],
      },
      {
        title: "Staff",
        list: [
          "Owner: everything, including money, receipts and staff.",
          "Manager: classes, students and fees.",
          "Teacher: the day’s classes, attendance and exam marks.",
        ],
        after: ["Add a staff member by their email address. When they log in with a Futels account on that email, they join your centre."],
      },
      {
        title: "Your data",
        text: [
          "Your centre’s data is yours. The owner can download the student list as a spreadsheet file (CSV) at any time. There is also an Android app, which you can download from the [Futels Store](/store); it opens the same centre.",
        ],
      },
    ],
    bn: [
      {
        title: "কাদের জন্য",
        text: [
          "[Futels Education](/futels-education) স্কুল, মাদ্রাসা, প্রাইভেট টিউটর আর কোচিং সেন্টারের জন্য। খাতা বা এক্সেলের বদলে ক্লাস, হাজিরা, মাসিক বেতন, রসিদ আর পরীক্ষার ফল এক জায়গায় রাখে, যেকোনো ফোন বা কম্পিউটারে। অভিভাবক কোনো অ্যাপ ছাড়াই বাংলায় রিপোর্ট দেখেন। সাথে বাংলায় ফ্রি অনলাইন কোর্সও আছে।",
        ],
      },
      {
        title: "সেন্টার চালু করুন",
        steps: [
          "[Futels Education](/futels-education) খুলে “সেন্টার চালু করুন” চাপুন।",
          "Futels অ্যাকাউন্টে লগ ইন করুন, না থাকলে খুলে নিন ([শুরু এখান থেকে](/docs/getting-started) দেখুন)।",
          "সেন্টারের নাম আর তথ্য লিখুন। এখন আপনি সেন্টারের মালিক।",
        ],
        after: [
          "ওপরে “নমুনা তথ্য” লেখা দেখালে অ্যাপটা ডেমো অবস্থায় আছে: সব চালিয়ে দেখতে পারবেন, তবে কিছু সেভ হবে না।",
        ],
      },
      {
        title: "ক্লাস আর শিক্ষার্থী",
        list: [
          "ক্লাস যোগ করুন: কোন কোন দিন, কয়টায়, মাসিক বেতন কত।",
          "শিক্ষার্থী একজন একজন করে যোগ করুন, অথবা পুরো তালিকা একবারে পেস্ট করুন। প্রত্যেকের অভিভাবকের মোবাইল নম্বর রাখুন।",
          "কারও আলাদা বেতন (বা বিনা বেতনে পড়া) রাখা যায়, অন্য ক্লাসে সরানো যায়, ছেড়ে গেলে পরে আবার ভর্তিও করা যায়।",
        ],
      },
      {
        title: "হাজিরা",
        steps: [
          "ক্লাস খুলে “হাজিরা” চাপুন। শুরুতে সবাই উপস্থিত থাকে।",
          "শুধু যারা আসেনি বা দেরিতে এসেছে, তাদের চাপুন।",
          "সেভ করুন। অনুপস্থিতদের অভিভাবককে জানাতে এসএমএস বোতাম চাপুন: আপনার ফোনের এসএমএস অ্যাপ মেসেজসহ খুলবে, সাধারণ এসএমএসের খরচে।",
        ],
      },
      {
        title: "বেতন, রসিদ আর হিসাব",
        list: [
          "এই মাসে কে দিয়েছে আর কার বাকি, পুরোনো বকেয়াসহ, এক নজরে দেখুন।",
          "ক্যাশ, বিকাশ, নগদ, রকেট বা ব্যাংকে টাকা নিন। প্রতিটা টাকা নেওয়ার নম্বরসহ রসিদ হয়, প্রিন্টও করা যায়।",
          "ভর্তি, পরীক্ষা বা বইয়ের মতো এককালীন ফি যোগ করুন।",
          "ভুল হয়েছে? মালিক রসিদ বাতিল করতে পারেন। রসিদটা “বাতিল” লেখা হয়ে খাতায় থেকে যায়, কখনো মোছে না।",
          "খরচ লিখে রাখুন, মাস শেষে আয়-ব্যয়ের রিপোর্ট প্রিন্ট করুন।",
        ],
      },
      {
        title: "পরীক্ষার ফল",
        text: [
          "পরীক্ষা তৈরি করে প্রত্যেকের নম্বর একবার লিখুন। মেধাক্রম, শতকরা হার আর SSC/HSC-র মতো গ্রেড নিজেই হিসাব হয়ে যায়।",
        ],
      },
      {
        title: "অভিভাবকের রিপোর্ট",
        text: [
          "প্রত্যেক শিক্ষার্থীর একটা আলাদা গোপন লিংক আছে, তাতে বেতন, হাজিরা আর ফল বাংলায় দেখায়। লিংকটা অভিভাবককে পাঠান: তাঁর কোনো অ্যাপ বা লগইন লাগবে না। যখন খুশি নতুন লিংক বানাতে বা বন্ধ করতে পারেন।",
        ],
      },
      {
        title: "স্টাফ",
        list: [
          "মালিক: সব কিছু, টাকা, রসিদ আর স্টাফসহ।",
          "ম্যানেজার: ক্লাস, শিক্ষার্থী আর বেতন।",
          "শিক্ষক: দিনের ক্লাস, হাজিরা আর পরীক্ষার নম্বর।",
        ],
        after: ["স্টাফের ইমেইল ঠিকানা দিয়ে তাঁকে যোগ করুন। ওই ইমেইলের Futels অ্যাকাউন্টে লগ ইন করলেই তিনি আপনার সেন্টারে যুক্ত হয়ে যাবেন।"],
      },
      {
        title: "আপনার তথ্য",
        text: [
          "সেন্টারের তথ্য আপনারই। মালিক যখন খুশি শিক্ষার্থীর তালিকা স্প্রেডশিট ফাইলে (CSV) নামিয়ে নিতে পারেন। একটা অ্যান্ড্রয়েড অ্যাপও আছে, [Futels স্টোর](/store) থেকে নামাতে পারেন; তাতে একই সেন্টার খোলে।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Security check
  {
    slug: "futels-security",
    name: "Futels Security",
    icon: "futels-security",
    group: "apps",
    summary: {
      en: "A free ten-second check of your website’s security, with what to fix in plain words.",
      bn: "দশ সেকেন্ডে আপনার ওয়েবসাইটের নিরাপত্তার ফ্রি চেক, কী ঠিক করতে হবে সহজ কথায়।",
    },
    description: {
      en: "How to use the free Futels Security website check: what it looks at, how to read the grade, whether it is safe and private, and how to get the problems fixed.",
      bn: "Futels Security-র ফ্রি ওয়েবসাইট চেক ব্যবহারের নিয়ম: কী কী দেখে, গ্রেড কীভাবে বুঝবেন, এটা নিরাপদ ও গোপন কি না, আর সমস্যা কীভাবে ঠিক করাবেন।",
    },
    open: { label: { en: "Check my website", bn: "আমার ওয়েবসাইট চেক করুন" }, href: "/futels-security" },
    updated: "2026-12-26",
    en: [
      {
        title: "Run a check",
        steps: [
          "Open [Futels Security](/futels-security).",
          "Type your website’s address, for example yourshop.com, and tap Check my website.",
          "In about ten seconds you get a grade from A to F and a list of problems, most urgent first, each with what it means and how to fix it.",
        ],
        after: ["It is free, with no sign-up."],
      },
      {
        title: "What it looks at",
        list: [
          "Connection: HTTPS, the certificate and when it expires, the TLS version, and whether http:// sends visitors to https://.",
          "Browser: the security headers that stop injected scripts, clickjacking and other tricks.",
          "Page: insecure http:// files and forms, code loaded from other websites, and a contact for reporting holes.",
          "Cookies: whether they are limited to HTTPS and kept away from other sites.",
          "Email: SPF and DMARC, which stop people sending fake email in your name.",
        ],
      },
      {
        title: "Read the result",
        text: [
          "The five padlocks stand for the five parts above. A lock that hangs open has a problem. One that isn’t quite shut has something to improve.",
          "The grade comes from points. Everything we check has some, and 90 or more out of 100 is an A, 75 a B, 60 a C and 40 a D. If the connection or a form isn’t safe, the grade is F whatever the points. Next to the better grades, the report says how many fixes take you there.",
          "The grade shows how well the site is protected from the outside, not whether it has been hacked. Start at the top of the list: the open locks come first. Many problems take only minutes for whoever runs your site.",
        ],
      },
      {
        title: "Is it safe and private?",
        text: [
          "Yes. The check only reads what any visitor’s browser sees. It doesn’t log in, fill in forms or try any attack, so it can’t harm the site. We don’t save which sites you check: a result is kept for five minutes only, so checking again is quick, and your recent checks are remembered in your own browser.",
          "Because it only looks from the outside, it isn’t a full security audit. It doesn’t test passwords, forms or your server.",
        ],
      },
      {
        title: "Get it fixed",
        text: [
          "Send us your site’s address through the [contact form](/contact). We fix what the check found and look for the common holes in sign-in, forms and admin pages, and tell you the cost before we start. We only test websites and systems you own, or that you have written permission to have tested.",
        ],
      },
    ],
    bn: [
      {
        title: "চেক করুন",
        steps: [
          "[Futels Security](/futels-security) খুলুন।",
          "আপনার ওয়েবসাইটের ঠিকানা লিখুন, যেমন yourshop.com, তারপর “আমার ওয়েবসাইট চেক করুন” বোতাম চাপুন।",
          "প্রায় দশ সেকেন্ডে A থেকে F-এর মধ্যে একটা গ্রেড আর সমস্যার তালিকা পাবেন, সবচেয়ে জরুরিটা আগে, প্রতিটার মানে আর ঠিক করার উপায়সহ।",
        ],
        after: ["ফ্রি, সাইন আপ লাগে না।"],
      },
      {
        title: "কী কী দেখে",
        list: [
          "সংযোগ: HTTPS, সার্টিফিকেট আর তার মেয়াদ, TLS সংস্করণ, আর http:// দিয়ে ঢুকলে https://-এ পাঠায় কি না।",
          "ব্রাউজার: যে সিকিউরিটি হেডার বাইরের স্ক্রিপ্ট ঢোকানো, ক্লিকজ্যাকিং আর এমন কৌশল আটকায়।",
          "পেজ: অনিরাপদ http:// ফাইল আর ফর্ম, অন্য সাইট থেকে আনা কোড, আর নিরাপত্তার ফাঁক জানানোর ঠিকানা।",
          "কুকি: শুধু HTTPS-এ চলে কি না, আর অন্য সাইট থেকে আলাদা রাখা কি না।",
          "ইমেইল: SPF আর DMARC, যা আপনার নামে ভুয়া ইমেইল পাঠানো ঠেকায়।",
        ],
      },
      {
        title: "ফলাফল বোঝার নিয়ম",
        text: [
          "পাঁচটা তালা মানে ওপরের পাঁচটা অংশ। যে তালা খোলা ঝুলছে, সেখানে সমস্যা আছে। যেটা পুরো লাগেনি, সেখানে কিছু ঠিক করা দরকার।",
          "গ্রেড আসে নম্বর থেকে। যা যা চেক করি সবকিছুর নম্বর আছে: ১০০-তে ৯০ বা তার বেশি পেলে A, ৭৫ পেলে B, ৬০ পেলে C, ৪০ পেলে D। সংযোগ বা কোনো ফর্ম নিরাপদ না হলে নম্বর যতই হোক, গ্রেড F। কয়টা সমস্যা ঠিক করলে গ্রেড কত হবে, রিপোর্টে সেটাও লেখা থাকে।",
          "গ্রেড বলে বাইরে থেকে সাইটটা কতটা সুরক্ষিত, সাইট হ্যাক হয়েছে কি না তা নয়। তালিকার ওপর থেকে শুরু করুন: খোলা তালাগুলো আগে থাকে। আপনার সাইট যিনি চালান, তাঁর কাছে অনেক সমস্যা ঠিক করতে কয়েক মিনিটই লাগে।",
        ],
      },
      {
        title: "এটা কি নিরাপদ আর গোপন?",
        text: [
          "হ্যাঁ। চেক শুধু তা-ই পড়ে, যা যেকোনো দর্শকের ব্রাউজার দেখে। লগ ইন করে না, ফর্ম পূরণ করে না, কোনো হামলাও চালায় না, তাই সাইটের ক্ষতি হতে পারে না। কোন সাইট চেক করলেন, আমরা রাখি না: ফলাফল মাত্র পাঁচ মিনিট রাখা হয় যাতে আবার চেক করলে তাড়াতাড়ি হয়, আর আপনার সাম্প্রতিক চেকগুলো আপনার নিজের ব্রাউজারে থাকে।",
          "শুধু বাইরে থেকে দেখে বলে এটা পুরো নিরাপত্তা পরীক্ষা নয়। পাসওয়ার্ড, ফর্ম বা সার্ভার পরীক্ষা করে না।",
        ],
      },
      {
        title: "ঠিক করিয়ে নিন",
        text: [
          "[যোগাযোগ ফর্মে](/contact) সাইটের ঠিকানা পাঠান। চেকে যা পাওয়া গেছে আমরা ঠিক করি, লগইন, ফর্ম আর অ্যাডমিন পাতার সাধারণ ফাঁকগুলোও খুঁজি, আর কাজ শুরুর আগেই খরচ জানাই। শুধু আপনার নিজের, বা লিখিত অনুমতি আছে এমন ওয়েবসাইট আর সিস্টেমই আমরা পরীক্ষা করি।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Finance
  {
    slug: "futels-finance",
    name: "Futels Finance",
    icon: "futels-finance",
    group: "services",
    summary: {
      en: "See what you keep of every ৳100, work out a loan or savings, and get help with a money plan.",
      bn: "১০০ টাকা বেচলে কত থাকে দেখুন, লোনের কিস্তি আর সঞ্চয়ের হিসাব করুন, আর টাকার পরিকল্পনায় সাহায্য নিন।",
    },
    description: {
      en: "How to use Futels Finance: the coin tray that shows what you keep of every ৳100, the loan and savings calculators, papers for a bank loan, and how to ask us for a written money plan.",
      bn: "Futels Finance কীভাবে ব্যবহার করবেন: ১০০ টাকায় আপনার কত থাকে তা দেখানো কয়েনের ট্রে, লোনের কিস্তি আর সঞ্চয়ের হিসাব, ব্যাংক লোনের কাগজ, আর লিখিত পরিকল্পনার জন্য কীভাবে বলবেন।",
    },
    open: { label: { en: "Open Futels Finance", bn: "Futels Finance খুলুন" }, href: "/finance" },
    updated: "2026-12-26",
    en: [
      {
        title: "What it is",
        text: [
          "[Futels Finance](/finance) helps small businesses with their money. The calculators at the top of the page are free: they show where every ৳100 goes. When you need more than that, we sit down with your numbers and write a plan with you: budgets, money in and money out, prices and simple bookkeeping.",
        ],
      },
      {
        title: "See what you keep of every ৳100",
        steps: [
          "Put in what one item costs you and what you sell it for.",
          "Put in how many you sell in a month, and your fixed costs: rent, salaries, electricity, what you pay even if you sell nothing.",
          "Look at the tray. Each coin is one taka out of ৳100 you sell: copper pays for the goods, steel for the fixed costs, and gold is yours.",
        ],
        after: [
          "The big line under the tray says what you keep, and it changes while you move the sliders. The page also says how many you need to sell before you make a profit, and gives you one price to try. Press Try it to see what changes. No gold in the tray means no profit.",
          "Nothing you type is sent or saved. It is a quick check, not financial advice.",
        ],
      },
      {
        title: "Work out a loan or your savings",
        text: [
          "Choose Loan instalment above the tray and put in the amount, the interest and the number of months. You see what you’d pay each month, the interest in all, and what you’d save by paying it back sooner. Choose Savings to see what a monthly amount grows to. Both have a year-by-year table underneath.",
          "Ask your bank for its own rate: small business loans usually cost more than the policy rate, and your bank’s figure may differ a little because of fees.",
        ],
      },
      {
        title: "Get ready for the bank",
        text: [
          "The page lists the papers banks usually ask for. Tick the ones you have: the ticks stay in your browser, so they’re there when you come back. It also shows Bangladesh Bank’s policy rate, and when the next one starts if it has been announced.",
        ],
      },
      {
        title: "If you have trouble with your bank",
        text: [
          "Tell your own bank first. If it doesn’t sort out a problem with an account, a loan, a card or a fee, you can complain to Bangladesh Bank: call its hotline, 16236, or use the complaint form the page links to. That is Bangladesh Bank’s own service; Futels isn’t part of it.",
        ],
      },
      {
        title: "Ask for a money plan",
        text: [
          "Pick the worry on the page that sounds like yours, and the [contact form](/contact) opens with it already written. We’ll tell you how we can help, the cost and the time. We can also write a business plan for a bank loan with you.",
          "We don’t give loans or investment advice, and for tax returns or audits you still need a licensed accountant or tax adviser.",
        ],
      },
    ],
    bn: [
      {
        title: "Futels Finance কী",
        text: [
          "[Futels Finance](/finance) ছোট ব্যবসার টাকার হিসাবে সাহায্য করে। পাতার উপরের হিসাবগুলো ফ্রি: প্রতি ১০০ টাকা কোথায় যায়, সেটা দেখায়। এর চেয়ে বেশি লাগলে আপনার হিসাব নিয়ে আপনার সাথে বসে আমরা লিখিত পরিকল্পনা বানাই: বাজেট, টাকা আসা-যাওয়া, দাম ঠিক করা আর সহজে হিসাব রাখা।",
        ],
      },
      {
        title: "১০০ টাকায় আপনার কত থাকে, দেখুন",
        steps: [
          "একটা পণ্যে আপনার খরচ কত আর কত দামে বেচেন, লিখুন।",
          "মাসে কয়টা বিক্রি হয় আর মাসের বাঁধা খরচ কত, লিখুন। বাঁধা খরচ মানে ভাড়া, বেতন, বিদ্যুৎ: কিছু না বেচলেও যা দিতে হয়।",
          "ট্রের দিকে দেখুন। প্রতিটা কয়েন আপনার ১০০ টাকা বিক্রির এক টাকা: তামার কয়েন যায় পণ্যের খরচে, স্টিলেরগুলো বাঁধা খরচে, আর সোনালিগুলো আপনার।",
        ],
        after: [
          "ট্রের নিচে বড় করে লেখা থাকে আপনার কত থাকছে, স্লাইডার সরালে সেটাও বদলায়। মাসে কয়টা বেচলে লাভ শুরু হবে, তাও পাবেন, সাথে একটা দামের পরামর্শ। “বসিয়ে দেখুন” চাপলে দেখবেন কী বদলায়। ট্রেতে সোনালি কয়েন না থাকলে বুঝবেন, কোনো লাভ থাকছে না।",
          "যা লেখেন, তা কোথাও পাঠানো বা রাখা হয় না। এটা চটজলদি একটা হিসাব, আর্থিক পরামর্শ নয়।",
        ],
      },
      {
        title: "লোনের কিস্তি আর সঞ্চয়ের হিসাব",
        text: [
          "ট্রের উপরে “লোনের কিস্তি” বেছে নিয়ে লোনের পরিমাণ, সুদের হার আর কত মাসে শোধ করবেন, লিখুন। দেখবেন মাসে কত দিতে হবে, মোট সুদ কত, আর আগে শোধ করলে কত বাঁচবে। “সঞ্চয়” বেছে নিলে দেখবেন মাসে মাসে রাখা টাকা বেড়ে কত হয়। দুটোর নিচেই বছর ধরে হিসাবের একটা তালিকা আছে।",
          "নিজের ব্যাংকের হারটা জেনে নিন: ছোট ব্যবসার লোনে সুদ সাধারণত পলিসি রেটের চেয়ে বেশি হয়, আর ফি-র কারণে ব্যাংকের হিসাব একটু আলাদা হতে পারে।",
        ],
      },
      {
        title: "ব্যাংকে যাওয়ার আগে",
        text: [
          "ব্যাংক সাধারণত যে কাগজগুলো চায়, পাতায় তার তালিকা আছে। যেগুলো আছে, টিক দিন। টিকগুলো আপনার ব্রাউজারেই থাকে, পরে এলে আবার পাবেন। বাংলাদেশ ব্যাংকের পলিসি রেটও দেখা যায়, আর নতুন হার ঘোষণা হলে সেটা কবে থেকে চালু হবে তা-ও।",
        ],
      },
      {
        title: "ব্যাংক নিয়ে সমস্যা হলে",
        text: [
          "আগে নিজের ব্যাংকে জানান। অ্যাকাউন্ট, লোন, কার্ড বা ফি নিয়ে সমস্যার সমাধান না হলে বাংলাদেশ ব্যাংকে অভিযোগ করতে পারেন: হটলাইন ১৬২৩৬ নম্বরে কল করুন, বা পাতায় দেওয়া অভিযোগের ফর্ম ব্যবহার করুন। এটা বাংলাদেশ ব্যাংকের নিজস্ব সেবা, Futels-এর সাথে যুক্ত নয়।",
        ],
      },
      {
        title: "টাকার পরিকল্পনা চাইলে",
        text: [
          "পাতায় যে সমস্যাটা আপনার সাথে মেলে সেটা বেছে নিন, [যোগাযোগ ফর্মে](/contact) সেটা আগে থেকেই লেখা থাকবে। আমরা জানাবো কীভাবে সাহায্য করতে পারি, খরচ কত আর কত দিন লাগবে। ব্যাংক লোনের জন্য ব্যবসার পরিকল্পনাও আপনার সাথে বসে লিখে দিই।",
          "আমরা লোন দিই না, বিনিয়োগের পরামর্শও দিই না। আয়কর রিটার্ন বা অডিটের জন্য লাইসেন্সধারী হিসাবরক্ষক বা কর পরামর্শক লাগবে।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Web
  {
    slug: "futels-web",
    name: "Futels Web",
    icon: "futels-web",
    group: "services",
    summary: {
      en: "Websites, apps, SEO, ads and online payments, plus a free website speed test.",
      bn: "ওয়েবসাইট, অ্যাপ, SEO, বিজ্ঞাপন আর অনলাইনে টাকা নেওয়া, সাথে ওয়েবসাইটের গতির ফ্রি পরীক্ষা।",
    },
    description: {
      en: "How Futels Web works: test your website’s speed for free, choose the services you need, get a quote, and what happens after you say yes.",
      bn: "Futels Web কীভাবে কাজ করে: ওয়েবসাইটের গতি ফ্রি পরীক্ষা, দরকারি সেবা বাছাই, দাম জানা, আর রাজি হওয়ার পর কী হয়।",
    },
    open: { label: { en: "Open Futels Web", bn: "Futels Web খুলুন" }, href: "/futels-web" },
    updated: "2026-12-08",
    en: [
      {
        title: "What we do",
        text: [
          "[Futels Web](/futels-web) designs and builds websites, web apps and Android apps, brings you customers with SEO and Meta and Google ads, sets up online payments with SSLCOMMERZ, and keeps it all secure.",
        ],
      },
      {
        title: "Test your website’s speed",
        steps: [
          "On the Futels Web page, type your website’s address.",
          "Google opens it the way a real phone would and times it. This takes up to a minute.",
          "You get a speed score, what each number means, and a list of what to fix.",
        ],
        after: ["It is free and uses Google PageSpeed Insights."],
      },
      {
        title: "Get a quote",
        steps: [
          "On the Futels Web page, tap the services you need.",
          "Tap Get a quote and tell us a little about your business and what you want.",
          "We reply with the cost and the time in writing, before any work starts.",
        ],
      },
      {
        title: "Good to know",
        list: [
          "Nobody can honestly promise first place on Google, so we don’t. We fix what holds your site back and show you the numbers before and after.",
          "Domain names, hosting and ad budgets are paid to other companies and stay in your name.",
          "Need bigger custom software, like a business system? See [Futels Developer](/docs/futels-developer).",
        ],
      },
    ],
    bn: [
      {
        title: "আমরা যা করি",
        text: [
          "[Futels Web](/futels-web) ওয়েবসাইট, ওয়েব অ্যাপ আর অ্যান্ড্রয়েড অ্যাপ ডিজাইন করে বানায়, SEO আর Meta ও Google বিজ্ঞাপন দিয়ে গ্রাহক আনে, SSLCOMMERZ দিয়ে অনলাইনে টাকা নেওয়ার ব্যবস্থা করে, আর সব কিছু সুরক্ষিত রাখে।",
        ],
      },
      {
        title: "ওয়েবসাইটের গতি পরীক্ষা",
        steps: [
          "Futels Web পাতায় আপনার ওয়েবসাইটের ঠিকানা লিখুন।",
          "Google সাইটটা একটা আসল ফোনের মতো করে খুলে সময় মাপে। এক মিনিট পর্যন্ত লাগতে পারে।",
          "গতির স্কোর, প্রতিটা সংখ্যার মানে আর কী কী ঠিক করতে হবে তার তালিকা পাবেন।",
        ],
        after: ["ফ্রি, Google PageSpeed Insights দিয়ে মাপা।"],
      },
      {
        title: "দাম জানুন",
        steps: [
          "Futels Web পাতায় যে সেবাগুলো লাগবে, সেগুলোয় চাপুন।",
          "“দাম জানুন” চেপে আপনার ব্যবসা আর কী চান, একটু লিখুন।",
          "কাজ শুরুর আগেই আমরা খরচ আর সময় লিখে জানাই।",
        ],
      },
      {
        title: "যা জানা দরকার",
        list: [
          "Google-এ এক নম্বরে আনার কথা কেউ সৎভাবে দিতে পারে না, তাই আমরাও দিই না। সাইট যেসব কারণে পিছিয়ে আছে, সেগুলো ঠিক করি আর আগে-পরের সংখ্যা দেখাই।",
          "ডোমেইন, হোস্টিং আর বিজ্ঞাপনের টাকা অন্য কোম্পানিকে দিতে হয়, আর সেগুলো আপনার নামেই থাকে।",
          "ব্যবসা চালানোর বড় সফটওয়্যার লাগলে [Futels Developer](/docs/futels-developer) দেখুন।",
        ],
      },
    ],
  },

  // ───────────────────────────────────────────── Futels Developer
  {
    slug: "futels-developer",
    name: "Futels Developer",
    icon: "futels-developer",
    group: "services",
    summary: {
      en: "Custom software made for the way your business works: billing, stock, staff, reports and more.",
      bn: "আপনার ব্যবসার কাজের ধরন মেনে বানানো সফটওয়্যার: বিল, স্টক, স্টাফ, রিপোর্ট আর আরও অনেক কিছু।",
    },
    description: {
      en: "How a Futels Developer project works: what we can build, how to start, the written quote, building in small steps, going live and the optional care plan.",
      bn: "Futels Developer-এর প্রজেক্ট কীভাবে চলে: কী বানাতে পারি, কীভাবে শুরু, লিখিত দাম, ধাপে ধাপে বানানো, চালু করা আর ইচ্ছামতো দেখাশোনার প্ল্যান।",
    },
    open: { label: { en: "Open Futels Developer", bn: "Futels Developer খুলুন" }, href: "/futels-developer" },
    updated: "2026-12-08",
    en: [
      {
        title: "What we build",
        text: [
          "[Futels Developer](/futels-developer) makes software tools for one business’s own way of working. For example:",
        ],
        list: [
          "Billing: make a bill in seconds and see who has paid and who still owes.",
          "Stock: know what is in the shop or the warehouse, with a warning before something runs out.",
          "Staff: attendance, leave and salary sheets in one place.",
          "Reports: sales, costs and profit for the day, month or year.",
          "Customers: every customer’s orders, dues and phone number, easy to find.",
          "AI: an assistant that answers from your own documents, or reads forms and types the data in.",
        ],
      },
      {
        title: "How a project goes",
        steps: [
          "Tell us how you work today: what your team does by hand, and what takes the most time. Use the [contact form](/contact).",
          "We tell you the cost and the time in a written quote, before any work starts.",
          "We show you the working software in small steps, so you can ask for changes early.",
          "We set it up, show your team how to use it, and fix problems afterwards.",
        ],
      },
      {
        title: "What you can count on",
        list: [
          "It works on phones and computers, in Bangla or English, whichever suits your team.",
          "Your data stays yours, and you can take it out any time.",
          "After it’s live, an optional monthly care plan covers hosting, backups and fixes.",
          "Payment rules, including cancelling partway, are in our [refund policy](/refund).",
        ],
      },
    ],
    bn: [
      {
        title: "আমরা যা বানাই",
        text: [
          "[Futels Developer](/futels-developer) একটা নির্দিষ্ট ব্যবসার নিজের কাজের ধরন মেনে সফটওয়্যার বানায়। যেমন:",
        ],
        list: [
          "বিল: কয়েক সেকেন্ডে বিল, আর কে দিয়েছে কার বাকি, এক নজরে।",
          "স্টক: দোকান বা গুদামে কী আছে, কিছু ফুরোনোর আগেই সতর্কতা।",
          "স্টাফ: হাজিরা, ছুটি আর বেতনের শিট এক জায়গায়।",
          "রিপোর্ট: দিনের, মাসের বা বছরের বিক্রি, খরচ আর লাভ।",
          "গ্রাহক: প্রত্যেক গ্রাহকের অর্ডার, বাকি আর ফোন নম্বর, সহজে খুঁজে পাওয়া যায়।",
          "AI: আপনার নিজের কাগজপত্র থেকে উত্তর দেওয়া সহকারী, বা ফর্ম পড়ে তথ্য তুলে দেওয়া।",
        ],
      },
      {
        title: "প্রজেক্ট যেভাবে চলে",
        steps: [
          "আজ আপনারা কীভাবে কাজ করেন বলুন: দল হাতে কী করে, কোন কাজে সবচেয়ে বেশি সময় যায়। [যোগাযোগ ফর্মে](/contact) লিখুন।",
          "কাজ শুরুর আগেই লিখিত দামে খরচ আর সময় জানাই।",
          "ছোট ছোট ধাপে চালু সফটওয়্যার দেখাই, যাতে শুরুতেই বদল চাইতে পারেন।",
          "চালু করে দিই, আপনার দলকে ব্যবহার শিখিয়ে দিই, পরে সমস্যা হলে ঠিক করি।",
        ],
      },
      {
        title: "যার ওপর ভরসা রাখতে পারেন",
        list: [
          "ফোন আর কম্পিউটার দুটোতেই চলে, বাংলা বা ইংরেজিতে, আপনার দলের যেটা সুবিধা।",
          "আপনার তথ্য আপনারই, যখন খুশি বের করে নিতে পারেন।",
          "চালুর পর চাইলে মাসিক দেখাশোনার প্ল্যান নিতে পারেন: হোস্টিং, ব্যাকআপ আর সমস্যা ঠিক করা।",
          "টাকা দেওয়ার নিয়ম, মাঝপথে বাতিলসহ, আছে [রিফান্ড নীতিতে](/refund)।",
        ],
      },
    ],
  },
];

export const docGuide = (slug: string) => DOC_GUIDES.find((guide) => guide.slug === slug);
