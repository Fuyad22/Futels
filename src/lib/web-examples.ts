// The sample website on /futels-web (components/web-sample.tsx): a small shop, a café and a school.
// They are examples, not customers: no real business names, no reviews, no results. The pictures are
// our own 3D renders (brand/web-example). Each text is a pair, so a page sends only its own language.

import type { Lang } from "./i18n-paths";

export type SampleKind = "shop" | "cafe" | "school";

type Pair = { en: string; bn: string };
type Item = { name: Pair; price?: Pair; image?: string; icon?: string };
type Kind = {
  kind: SampleKind;
  label: Pair; // the choice: Shop, Café, School
  name: Pair; // shown until the visitor types their own business name
  menu: [Pair, Pair];
  title: Pair;
  text: Pair;
  button: Pair;
  items: [Item, Item, Item];
  search: Pair; // the lines under the name in a search result
  list: { title: Pair; rows: [Pair, Pair][] }; // what the owner sees: orders, bookings, applications
  pay: { what: Pair; amount: Pair };
  steps: [Pair, Pair, Pair];
};

const p = (en: string, bn: string): Pair => ({ en, bn });

const KINDS: Kind[] = [
  {
    kind: "shop",
    label: p("Shop", "দোকান"),
    name: p("Your shop", "আপনার দোকান"),
    menu: [p("Products", "সব পণ্য"), p("Contact", "যোগাযোগ")],
    title: p("Clay pots, made by hand", "হাতে বানানো মাটির জিনিস"),
    text: p("Cups, bowls and jugs.", "ঘরের জন্য কাপ, বাটি আর জগ।"),
    button: p("Shop now", "এখনই কিনুন"),
    items: [
      { name: p("Clay cup", "মাটির কাপ"), price: p("৳350", "৳৩৫০"), image: "shop-cup" },
      { name: p("Clay bowl", "মাটির বাটি"), price: p("৳480", "৳৪৮০"), image: "shop-bowl" },
      { name: p("Clay jug", "মাটির জগ"), price: p("৳950", "৳৯৫০"), image: "shop-jug" },
    ],
    search: p("Handmade clay cups, bowls and jugs. Order online.", "হাতে বানানো মাটির কাপ, বাটি আর জগ। অনলাইনে অর্ডার করুন।"),
    list: {
      title: p("Today’s orders", "আজকের অর্ডার"),
      rows: [
        [p("Clay jug", "মাটির জগ"), p("New", "নতুন")],
        [p("2 clay cups", "২টি মাটির কাপ"), p("Packed", "প্যাক হয়েছে")],
        [p("Clay bowl", "মাটির বাটি"), p("Sent", "পাঠানো হয়েছে")],
      ],
    },
    pay: { what: p("Clay cup", "মাটির কাপ"), amount: p("৳350", "৳৩৫০") },
    steps: [p("Choose", "পছন্দ করুন"), p("Address", "ঠিকানা দিন"), p("Pay", "টাকা দিন")],
  },
  {
    kind: "cafe",
    label: p("Café", "ক্যাফে"),
    name: p("Your café", "আপনার ক্যাফে"),
    menu: [p("Menu", "মেনু"), p("Contact", "যোগাযোগ")],
    title: p("Good tea, good company", "এক কাপ চা, একটু আড্ডা"),
    text: p("Order ahead, or book a table.", "আগেই অর্ডার দিন, বা টেবিল বুক করুন।"),
    button: p("Book a table", "টেবিল বুক করুন"),
    items: [
      { name: p("Milk tea", "দুধ চা"), price: p("৳40", "৳৪০"), image: "cafe-milk" },
      { name: p("Lemon tea", "লেবু চা"), price: p("৳30", "৳৩০"), image: "cafe-lemon" },
      { name: p("Biscuits", "বিস্কুট"), price: p("৳25", "৳২৫"), image: "cafe-biscuit" },
    ],
    search: p("Milk tea, lemon tea and biscuits. Book a table online.", "দুধ চা, লেবু চা আর বিস্কুট। অনলাইনে টেবিল বুক করুন।"),
    list: {
      title: p("Today’s bookings", "আজকের বুকিং"),
      rows: [
        [p("6 people, 8 pm", "৬ জন, রাত ৮টা"), p("New", "নতুন")],
        [p("4 people, 5 pm", "৪ জন, বিকেল ৫টা"), p("Confirmed", "নিশ্চিত")],
        [p("2 people, 6 pm", "২ জন, সন্ধ্যা ৬টা"), p("Confirmed", "নিশ্চিত")],
      ],
    },
    pay: { what: p("2 milk teas", "২ কাপ দুধ চা"), amount: p("৳80", "৳৮০") },
    steps: [p("Pick a time", "সময় বাছুন"), p("How many", "কয়জন"), p("Book", "বুক করুন")],
  },
  {
    kind: "school",
    label: p("School", "স্কুল"),
    name: p("Your school", "আপনার স্কুল"),
    menu: [p("Notices", "নোটিশ"), p("Contact", "যোগাযোগ")],
    title: p("Where learning begins", "শেখার শুরু এখান থেকে"),
    text: p("Admission, notices and results in one place.", "ভর্তি, নোটিশ আর ফলাফল, সব এক জায়গায়।"),
    button: p("Apply now", "ভর্তির আবেদন"),
    items: [
      { name: p("Admission", "ভর্তি"), icon: "pen" },
      { name: p("Timetable", "ক্লাস রুটিন"), icon: "calendar" },
      { name: p("Results", "ফলাফল"), icon: "star" },
    ],
    search: p("Admission forms, class timetables, notices and results.", "ভর্তির আবেদন, ক্লাস রুটিন, নোটিশ আর ফলাফল।"),
    list: {
      title: p("New applications", "নতুন আবেদন"),
      rows: [
        [p("Class 9", "নবম শ্রেণি"), p("New", "নতুন")],
        [p("Class 6", "ষষ্ঠ শ্রেণি"), p("Checked", "দেখা হয়েছে")],
        [p("Class 3", "তৃতীয় শ্রেণি"), p("Checked", "দেখা হয়েছে")],
      ],
    },
    pay: { what: p("Admission fee", "ভর্তি ফি"), amount: p("৳500", "৳৫০০") },
    steps: [p("Open the form", "ফর্ম খুলুন"), p("Fill it in", "তথ্য দিন"), p("Send", "জমা দিন")],
  },
];

const WORDS = {
  live: p("Live", "লাইভ"),
  ad: p("Sponsored", "বিজ্ঞাপন"),
  visitors: p("Visitors this week", "এই সপ্তাহের ভিজিটর"),
  pay: p("Pay", "টাকা দিন"),
  paid: p("Payment received", "টাকা পাওয়া গেছে"),
  bkash: p("bKash", "বিকাশ"),
  nagad: p("Nagad", "নগদ"),
  card: p("Card", "কার্ড"),
  search: p("Search", "খুঁজুন"),
  numbers: p("123", "১২৩"),
};

export type SampleItem = { name: string; price?: string; image?: string; icon?: string };
export type SampleSite = {
  kind: SampleKind;
  label: string;
  name: string;
  menu: string[];
  title: string;
  text: string;
  button: string;
  items: SampleItem[];
  search: string;
  list: { title: string; rows: string[][] };
  pay: { what: string; amount: string };
  steps: string[];
};
export type SampleWords = Record<keyof typeof WORDS, string>;

/** The three sample websites and their shared words, in one language. */
export function sampleSites(lang: Lang): { sites: SampleSite[]; words: SampleWords } {
  const say = (pair: Pair) => pair[lang];
  return {
    sites: KINDS.map((k) => ({
      kind: k.kind,
      label: say(k.label),
      name: say(k.name),
      menu: k.menu.map(say),
      title: say(k.title),
      text: say(k.text),
      button: say(k.button),
      items: k.items.map((i) => ({ name: say(i.name), price: i.price && say(i.price), image: i.image, icon: i.icon })),
      search: say(k.search),
      list: { title: say(k.list.title), rows: k.list.rows.map((row) => row.map(say)) },
      pay: { what: say(k.pay.what), amount: say(k.pay.amount) },
      steps: k.steps.map(say),
    })),
    words: Object.fromEntries(Object.entries(WORDS).map(([key, pair]) => [key, say(pair)])) as SampleWords,
  };
}
