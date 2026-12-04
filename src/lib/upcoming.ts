// Apps Futels is building next, shown on /upcoming. Keep this honest:
// - "built" only when the app exists and is being tested; everything else is "planned".
// - Dates are estimates (month and year) and say so on the page. Move them when plans change.
// - When an app launches, take it off this list and add it to lib/store.ts.

type Text = { en: string; bn: string };

export type UpcomingStatus = "built" | "in-development" | "planned";

export type UpcomingApp = {
  /** Icon file in public/icons/products (drawn in brand/app-icons). */
  icon: string;
  name: string;
  platform: Text;
  status: UpcomingStatus;
  /** Estimated release, "YYYY-MM". */
  eta: string;
  tagline: Text;
  points: Text[];
};

export const UPCOMING_STATUS: Record<UpcomingStatus, Text> = {
  built: { en: "Built, in final testing", bn: "তৈরি, শেষ পরীক্ষা চলছে" },
  "in-development": { en: "In development", bn: "তৈরি হচ্ছে" },
  planned: { en: "Planned", bn: "পরিকল্পনায়" },
};

const WINDOWS: Text = { en: "Windows app", bn: "উইন্ডোজ অ্যাপ" };

export const UPCOMING_APPS: UpcomingApp[] = [
  {
    icon: "futels-vault",
    name: "Futels Vault",
    platform: WINDOWS,
    status: "built",
    eta: "2027-01",
    tagline: {
      en: "Keeps developers’ passwords and API keys locked away, and stops them leaking into code.",
      bn: "ডেভেলপারদের পাসওয়ার্ড আর API কী তালাবন্ধ রাখে, কোডের ভেতর দিয়ে ফাঁস হতে দেয় না।",
    },
    points: [
      { en: "Each project’s keys in one encrypted vault", bn: "প্রতিটা প্রজেক্টের কী এক জায়গায়, এনক্রিপ্ট করা" },
      { en: "Stops a commit that would leak a key", bn: "কী ফাঁস হবে এমন কমিট আটকে দেয়" },
      { en: "Works offline and never connects to the internet", bn: "ইন্টারনেট ছাড়াই চলে, কোথাও কিছু পাঠায় না" },
    ],
  },
  {
    icon: "futels-cms",
    name: "Futels CMS",
    platform: { en: "Web app", bn: "ওয়েব অ্যাপ" },
    status: "built",
    eta: "2027-02",
    tagline: {
      en: "Change your website’s pages yourself, and see how well Google will find them.",
      bn: "নিজের ওয়েবসাইটের লেখা নিজেই বদলান, আর দেখুন গুগলে পেজটা কতটা ভালোভাবে আসবে।",
    },
    points: [
      { en: "Write and publish pages in Bangla or English", bn: "বাংলা বা ইংরেজিতে পেজ লিখে প্রকাশ করুন" },
      { en: "A search score and a Google preview for every page", bn: "প্রতিটা পেজের সার্চ স্কোর আর গুগলে কেমন দেখাবে" },
      { en: "Every change is kept, so you can go back", bn: "প্রতিটা বদল জমা থাকে, চাইলে আগেরটায় ফেরা যায়" },
    ],
  },
  {
    icon: "futels-shop",
    name: "Futels Shop",
    platform: WINDOWS,
    status: "planned",
    eta: "2027-04",
    tagline: {
      en: "Billing and stock for shops, in Bangla, that keeps working without the internet.",
      bn: "দোকানের বিল আর মালের হিসাব, বাংলায়। ইন্টারনেট না থাকলেও চলবে।",
    },
    points: [
      { en: "Quick bills with printed receipts", bn: "ঝটপট বিল, রসিদ প্রিন্ট" },
      { en: "See what’s in stock and what’s running low", bn: "কোন মাল আছে, কোনটা ফুরিয়ে আসছে দেখুন" },
      { en: "Daily sales and a record of what customers owe", bn: "প্রতিদিনের বিক্রি আর বাকির খাতা" },
    ],
  },
  {
    icon: "futels-clinic",
    name: "Futels Clinic",
    platform: WINDOWS,
    status: "planned",
    eta: "2027-06",
    tagline: {
      en: "Patient records, appointments and prescriptions for small clinics and doctors’ chambers.",
      bn: "ছোট ক্লিনিক আর ডাক্তারের চেম্বারের জন্য রোগীর রেকর্ড, সিরিয়াল আর প্রেসক্রিপশন।",
    },
    points: [
      { en: "Each patient’s history in one place", bn: "প্রতিটা রোগীর আগের সব তথ্য এক জায়গায়" },
      { en: "An appointment queue for the day", bn: "দিনের সিরিয়াল সাজিয়ে রাখুন" },
      { en: "Printed prescriptions; records stay locked on your computer", bn: "প্রেসক্রিপশন প্রিন্ট, রেকর্ড থাকে আপনার কম্পিউটারেই, তালাবন্ধ" },
    ],
  },
  {
    icon: "futels-education",
    name: "Futels Education for Windows",
    platform: WINDOWS,
    status: "planned",
    eta: "2027-08",
    tagline: {
      en: "The coaching-centre app on a computer, working even when the internet is down.",
      bn: "কোচিং সেন্টারের অ্যাপ এবার কম্পিউটারে। ইন্টারনেট চলে গেলেও কাজ থামবে না।",
    },
    points: [
      { en: "Students, batches and attendance", bn: "ছাত্রছাত্রী, ব্যাচ আর হাজিরা" },
      { en: "Fees and who still has to pay", bn: "বেতন, আর কার টাকা বাকি" },
      { en: "Catches up with your online account when the internet is back", bn: "ইন্টারনেট ফিরলে অনলাইনের হিসাবের সঙ্গে মিলিয়ে নেয়" },
    ],
  },
  {
    icon: "futels-api-studio",
    name: "Futels API Studio",
    platform: WINDOWS,
    status: "planned",
    eta: "2027-09",
    tagline: {
      en: "For developers: send requests to an API, see the answer and test your app.",
      bn: "ডেভেলপারদের জন্য: API-তে রিকোয়েস্ট পাঠান, উত্তর দেখুন, অ্যাপ পরীক্ষা করুন।",
    },
    points: [
      { en: "Save requests in collections", bn: "রিকোয়েস্টগুলো সাজিয়ে জমা রাখুন" },
      { en: "Keys come from Futels Vault, never saved in plain text", bn: "কী আসে Futels Vault থেকে, খোলা অবস্থায় কোথাও জমা থাকে না" },
      { en: "Switch between test and live servers in one click", bn: "এক ক্লিকে টেস্ট আর আসল সার্ভার বদলান" },
    ],
  },
  {
    icon: "futels-data-studio",
    name: "Futels Data Studio",
    platform: WINDOWS,
    status: "planned",
    eta: "2027-11",
    tagline: {
      en: "For developers: look inside your databases and change data safely.",
      bn: "ডেভেলপারদের জন্য: ডাটাবেসের ভেতরের তথ্য দেখুন, নিরাপদে বদলান।",
    },
    points: [
      { en: "MongoDB, PostgreSQL and SQLite", bn: "MongoDB, PostgreSQL আর SQLite" },
      { en: "Opens read-only until you choose to edit", bn: "আপনি না চাইলে শুধু দেখা যায়, বদলানো যায় না" },
      { en: "Database passwords come from Futels Vault", bn: "ডাটাবেসের পাসওয়ার্ড আসে Futels Vault থেকে" },
    ],
  },
];

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** "January 2027" or "জানুয়ারি ২০২৭". */
export function etaLabel(eta: string, bn: boolean): string {
  const [year, month] = eta.split("-").map(Number);
  if (!bn) return `${MONTHS_EN[month - 1]} ${year}`;
  return `${MONTHS_BN[month - 1]} ${String(year).replace(/\d/g, (d) => BN_DIGITS[Number(d)])}`;
}
