// Bangla for the public site, keyed by the exact English text used in the pages.
// Anything missing here shows in English, so a new sentence never breaks a page.
// Product and technology names (Futels AI, Flutter, SEO…) stay in English, as people
// in Bangladesh see them in apps and ads. Keep the tone plain and friendly.
// Check coverage: node scripts/bangla-missing.mjs . --missing (tech names and the hidden Approvals text stay English on purpose).

export const BN: Record<string, string> = {
  // ---- navigation, footer, shared
  "Futels home": "Futels হোম",
  "Primary": "প্রধান মেনু",
  "Product": "পণ্য",
  "Products": "পণ্যসমূহ",
  "All products": "সব পণ্য",
  "Software for everyday work.": "প্রতিদিনের কাজের জন্য সফটওয়্যার।",
  "Log in": "লগ ইন",
  "Dashboard": "ড্যাশবোর্ড",
  "Contact us": "যোগাযোগ করুন",
  "Contact": "যোগাযোগ",
  "Open menu": "মেনু খুলুন",
  "Close menu": "মেনু বন্ধ করুন",
  "Futels on social media": "সোশ্যাল মিডিয়ায় Futels",
  "Footer": "ফুটার",
  "Privacy": "গোপনীয়তা",
  "Terms": "শর্তাবলি",
  "Refunds": "রিফান্ড",
  "Made in Bangladesh": "বাংলাদেশে তৈরি",
  "Finance": "Finance",
  "Work": "আমাদের কাজ",
  "News": "খবর",
  "Approach": "কাজের ধরন",
  "Team": "টিম",
  "FAQ": "প্রশ্নোত্তর",
  "Company": "কোম্পানি",
  "Website services": "ওয়েবসাইট সেবা",
  "Founder": "প্রতিষ্ঠাতা",
  "Trust": "আস্থা",
  "Trust & security": "আস্থা ও নিরাপত্তা",
  "Privacy policy": "গোপনীয়তা নীতি",
  "Terms of service": "সেবার শর্তাবলি",
  "Refund policy": "রিফান্ড নীতি",
  "Report a vulnerability": "নিরাপত্তা ত্রুটি জানান",
  "Account": "অ্যাকাউন্ট",
  "Create account": "অ্যাকাউন্ট খুলুন",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",

  // ---- product statuses and product lines
  "In development": "তৈরি হচ্ছে",
  "Planned": "পরিকল্পিত",
  "Taking projects": "প্রজেক্ট নিচ্ছি",
  "Invoices, receipts and payments for small businesses.": "ছোট ব্যবসার জন্য ইনভয়েস, রসিদ আর পেমেন্ট।",
  "Software for small businesses to send invoices, collect card, bKash and Nagad payments through licensed gateways like SSLCommerz, and keep simple accounts. Futels never holds customers' money.":
    "ছোট ব্যবসার জন্য সফটওয়্যার: ইনভয়েস পাঠানো, SSLCommerz-এর মতো লাইসেন্সপ্রাপ্ত গেটওয়ে দিয়ে কার্ড, বিকাশ ও নগদে টাকা নেওয়া, আর সহজ হিসাব রাখা। Futels কখনো গ্রাহকের টাকা নিজের কাছে রাখে না।",
  "Get notified": "চালু হলে জানুন",
  "Small AI tools for everyday business work.": "প্রতিদিনের ব্যবসার কাজের জন্য ছোট ছোট AI টুল।",
  "Small AI tools that save time on office work, like turning a long list of client comments into a clear to-do list.":
    "অফিসের কাজে সময় বাঁচানোর ছোট AI টুল, যেমন ক্লায়েন্টের লম্বা মন্তব্যের তালিকাকে পরিষ্কার করণীয় তালিকায় বদলে দেওয়া।",
  "Try Futels AI": "Futels AI চালিয়ে দেখুন",
  "Online courses, and tools for schools and coaching centres.": "অনলাইন কোর্স, আর স্কুল ও কোচিং সেন্টারের জন্য টুল।",
  "Free online courses in Bangla, and simple tools for schools, madrasas, tutors and coaching centres to manage classes, fees and exam marks.":
    "বাংলায় বিনামূল্যের অনলাইন কোর্স, আর স্কুল, মাদ্রাসা, টিউটর ও কোচিং সেন্টারের জন্য ক্লাস, বেতন ও পরীক্ষার নম্বর সামলানোর সহজ টুল।",
  "See Futels Education": "Futels Education দেখুন",
  "Custom websites and apps, built for you.": "আপনার জন্য বানানো ওয়েবসাইট ও অ্যাপ।",
  "We build websites, web apps and mobile apps for businesses. Tell us what you need and we'll tell you the cost and how long it takes.":
    "আমরা ব্যবসার জন্য ওয়েবসাইট, ওয়েব অ্যাপ ও মোবাইল অ্যাপ বানাই। কী দরকার জানান, আমরা খরচ আর কত সময় লাগবে তা জানাব।",
  "Start a project": "প্রজেক্ট শুরু করুন",
  "See past work": "আগের কাজ দেখুন",
  "Make the website you have faster, work on phones and get found.": "আপনার বর্তমান ওয়েবসাইটকে দ্রুত, ফোনের উপযোগী আর গুগলে খুঁজে পাওয়ার মতো করুন।",
  "For the website you already have: make it work on every screen, load faster, show up in search (SEO) and see who visits with analytics.":
    "আপনার বর্তমান ওয়েবসাইটের জন্য: সব স্ক্রিনে ঠিকমতো দেখানো, দ্রুত লোড হওয়া, সার্চে আসা (SEO) আর অ্যানালিটিক্সে কারা আসছে দেখা।",
  "See Futels Web services": "Futels Web-এর সেবা দেখুন",
  "Ask about your website": "আপনার ওয়েবসাইট নিয়ে জানতে চান",
  "A Bangla app for farmers: weather, crop diseases, prices.": "কৃষকের জন্য বাংলা অ্যাপ: আবহাওয়া, ফসলের রোগ, দাম।",
  "A Bangla app for farmers with local weather, a guide to common rice diseases and a notebook for crop prices. Checking a leaf photo for disease is being worked on.":
    "কৃষকের জন্য বাংলা অ্যাপ: স্থানীয় আবহাওয়া, ধানের সাধারণ রোগের গাইড আর ফসলের দামের খাতা। পাতার ছবি দেখে রোগ চেনার কাজ চলছে।",
  "See Futels Agriculture": "Futels Agriculture দেখুন",
  "Download the Android app (APK)": "অ্যান্ড্রয়েড অ্যাপ ডাউনলোড করুন (APK)",
  "We find and fix security holes in websites and apps.": "ওয়েবসাইট ও অ্যাপের নিরাপত্তা ত্রুটি খুঁজে ঠিক করি।",
  "We check websites and apps for security holes and help fix them before someone else finds them.":
    "আমরা ওয়েবসাইট ও অ্যাপের নিরাপত্তা ত্রুটি পরীক্ষা করি, আর অন্য কেউ খুঁজে পাওয়ার আগেই তা ঠিক করতে সাহায্য করি।",
  "Get early access": "আর্লি অ্যাক্সেস নিন",

  // ---- homepage
  "Software company": "সফটওয়্যার কোম্পানি",
  "Software for": "প্রতিদিনের কাজের",
  "everyday work.": "জন্য সফটওয়্যার।",
  "Apps for freelancers, schools, farmers and small businesses, plus custom websites and apps built to order.":
    "ফ্রিল্যান্সার, স্কুল, কৃষক আর ছোট ব্যবসার জন্য অ্যাপ, সাথে অর্ডার অনুযায়ী বানানো ওয়েবসাইট ও অ্যাপ।",
  "See our products": "আমাদের পণ্য দেখুন",
  "What Futels does": "Futels কী করে",
  "We make apps and websites for real, everyday jobs: running a class and collecting fees, checking on a rice crop, writing in Bangla and English. We also build custom websites and apps for other businesses.":
    "আমরা প্রতিদিনের আসল কাজের জন্য অ্যাপ আর ওয়েবসাইট বানাই: ক্লাস চালানো আর বেতন নেওয়া, ধানক্ষেতের খোঁজ রাখা, বাংলা ও ইংরেজিতে লেখা। অন্য ব্যবসার জন্যও আমরা ওয়েবসাইট ও অ্যাপ বানিয়ে দিই।",
  "What we make.": "আমরা যা বানাই।",
  "Some of these you can open today, others are still being built. Each card says which.":
    "এর কিছু আজই খুলে দেখা যায়, কিছু এখনো তৈরি হচ্ছে। প্রতিটি কার্ডে তা লেখা আছে।",
  "How we work": "আমরা কীভাবে কাজ করি",
  "Simple apps that are": "সহজ অ্যাপ, যা",
  "easy to use.": "ব্যবহারও সহজ।",
  "One job each.": "প্রতিটির একটাই কাজ।",
  "Every app solves one problem, so you can learn it in a few minutes.": "প্রতিটি অ্যাপ একটি সমস্যার সমাধান করে, তাই কয়েক মিনিটেই শিখে ফেলা যায়।",
  "Early and often.": "আগেভাগে, বারবার।",
  "We release early versions, listen to the people using them, and improve what they ask for.":
    "আমরা আগেভাগে প্রথম সংস্করণ চালু করি, ব্যবহারকারীদের কথা শুনি, আর তারা যা চান তা উন্নত করি।",
  "Nothing extra.": "বাড়তি কিছু নয়।",
  "Features nobody uses get removed, so the apps stay quick and clear.": "যে ফিচার কেউ ব্যবহার করে না তা বাদ দিই, তাই অ্যাপ দ্রুত আর পরিষ্কার থাকে।",
  "Who’s building Futels.": "কে Futels তৈরি করছেন।",
  "Futels is run by its founder and built in Bangladesh.": "Futels চালান এর প্রতিষ্ঠাতা, আর এটি তৈরি হচ্ছে বাংলাদেশে।",
  "Progress": "অগ্রগতি",
  "What we’ve done so far.": "এ পর্যন্ত যা করেছি।",
  "2026–09": "সেপ্টেম্বর ২০২৬",
  "2026–10": "অক্টোবর ২০২৬",
  "Company founded": "কোম্পানির যাত্রা শুরু",
  "Started Futels Technology in Bangladesh and planned the first apps and services.": "বাংলাদেশে Futels Technology শুরু, আর প্রথম অ্যাপ ও সেবার পরিকল্পনা।",
  "Product lineup set": "পণ্যের তালিকা ঠিক",
  "Added Futels AI, Education, Developer, Agriculture and Security to the plan. Futels Developer started taking client projects.":
    "পরিকল্পনায় যোগ হলো Futels AI, Education, Developer, Agriculture ও Security। Futels Developer ক্লায়েন্টের প্রজেক্ট নেওয়া শুরু করল।",
  "First apps online": "প্রথম অ্যাপগুলো অনলাইনে",
  "Early versions of Futels Education, Futels AI and the Futels Agriculture farmer app are online, with some features opening soon. Accounts with email checks and two-step login are ready for the beta.":
    "Futels Education, Futels AI আর Futels Agriculture-এর কৃষক অ্যাপের প্রাথমিক সংস্করণ অনলাইনে, কিছু ফিচার শিগগিরই চালু হবে। ইমেইল যাচাই আর ২-ধাপ লগইনসহ অ্যাকাউন্ট বেটার জন্য প্রস্তুত।",
  "Next": "এরপর",
  "More features": "আরও ফিচার",
  "More features in Futels AI, Futels Education and Futels Agriculture switch on, and we fix what early users tell us.":
    "Futels AI, Futels Education ও Futels Agriculture-এ আরও ফিচার চালু হবে, আর প্রথম ব্যবহারকারীরা যা জানাবেন তা ঠিক করব।",
  "Read all news": "সব খবর পড়ুন",
  "Questions": "প্রশ্ন",
  "Common questions.": "সাধারণ প্রশ্ন।",
  "Get in touch": "যোগাযোগ",
  "Talk to us.": "আমাদের সাথে কথা বলুন।",
  "Want early access to a new Futels product? Leave your email and we’ll tell you when it opens. Need a website or app built, or have a question?":
    "Futels-এর নতুন পণ্য আগেভাগে পেতে চান? ইমেইল দিন, চালু হলে আমরা জানাব। ওয়েবসাইট বা অ্যাপ বানাতে চান, বা কোনো প্রশ্ন আছে?",
  "Send us a message": "আমাদের বার্তা পাঠান",
  "We won’t share your email or send spam. Or write to us directly at": "আমরা আপনার ইমেইল কাউকে দেব না, স্প্যামও পাঠাব না। চাইলে সরাসরি লিখুন",
  "Payment": "পেমেন্ট",
  "Processing": "প্রক্রিয়া চলছে",
  "Succeeded": "সফল",
  "Card": "কার্ড",
  "Mobile wallet": "মোবাইল ওয়ালেট",
  "Bigger logo": "লোগো বড় করুন",
  "Navy, not blue": "নীল নয়, নেভি",
  "Send Friday": "শুক্রবার পাঠান",
  "Online courses": "অনলাইন কোর্স",
  "Classes & marks": "ক্লাস ও নম্বর",
  "Fees & receipts": "বেতন ও রসিদ",
  "Fits every screen": "সব স্ক্রিনে মানানসই",
  "Loads fast": "দ্রুত লোড হয়",
  "Found on Google": "গুগলে খুঁজে পাওয়া যায়",
  "Rice disease guide": "ধানের রোগের গাইড",
  "Weather · Prices · Advice": "আবহাওয়া · দাম · পরামর্শ",
  "HTTPS everywhere": "সবখানে HTTPS",
  "Logins locked down": "লগইন সুরক্ষিত",
  "Headers hardened": "সার্ভার সেটিং মজবুত",
  "Deployed": "চালু হয়েছে",

  // ---- homepage questions
  "Which Futels products can I use today?": "আজ Futels-এর কোন পণ্যগুলো ব্যবহার করা যায়?",
  "Futels Developer is taking website and app projects now. Early versions of Futels Education, Futels AI and Futels Agriculture are online, and some of their features are still being switched on. Futels Finance and Futels Security are planned.":
    "Futels Developer এখন ওয়েবসাইট ও অ্যাপের প্রজেক্ট নিচ্ছে। Futels Education, Futels AI ও Futels Agriculture-এর প্রাথমিক সংস্করণ অনলাইনে আছে, কিছু ফিচার এখনো চালু হচ্ছে। Futels Finance ও Futels Security পরিকল্পনায় আছে।",
  "Can Futels build something custom for me?": "Futels কি আমার জন্য নিজস্ব কিছু বানিয়ে দিতে পারে?",
  "Yes. Through Futels Developer we take on a small number of website, web app and mobile app projects. Email support@futels.tech with what you need and a rough timeline.":
    "হ্যাঁ। Futels Developer-এর মাধ্যমে আমরা অল্প কিছু ওয়েবসাইট, ওয়েব অ্যাপ ও মোবাইল অ্যাপের প্রজেক্ট নিই। কী দরকার আর আনুমানিক কবের মধ্যে, তা লিখে support@futels.tech-এ ইমেইল করুন।",
  "How much does a website or app cost?": "একটি ওয়েবসাইট বা অ্যাপ বানাতে কত খরচ?",
  "It depends on what it needs to do, so we don't publish one price. Tell us about your project on the contact page and we'll reply with a written quote, the cost and the time it takes, before any work starts. Asking for a quote is free.":
    "কী কী কাজ করতে হবে তার ওপর নির্ভর করে, তাই আমরা একটি নির্দিষ্ট দাম দিই না। যোগাযোগ পেজে আপনার প্রজেক্টের কথা জানান, কাজ শুরুর আগেই আমরা লিখিত কোটেশনে খরচ আর সময় জানাব। কোটেশন চাওয়া বিনামূল্যে।",
  "Do you work with clients outside Bangladesh?": "বাংলাদেশের বাইরের ক্লায়েন্টের সাথে কাজ করেন?",
  "Yes. We're based in Bangladesh and work online, so we can take on projects from anywhere. We write and talk in English and Bangla.":
    "হ্যাঁ। আমরা বাংলাদেশে থেকে অনলাইনে কাজ করি, তাই যেকোনো জায়গার প্রজেক্ট নিতে পারি। আমরা বাংলা ও ইংরেজিতে লিখি ও কথা বলি।",
  "Can you improve the website I already have?": "আমার বর্তমান ওয়েবসাইট কি উন্নত করে দিতে পারবেন?",
  "Yes, that's Futels Web: making a site work on phones, load faster, show up in search and measure visitors. Send us the link and what you'd like to be better.":
    "হ্যাঁ, সেটাই Futels Web: সাইটকে ফোনের উপযোগী করা, দ্রুত লোড করা, সার্চে আনা আর ভিজিটরের হিসাব রাখা। লিংক আর কী ভালো করতে চান তা পাঠান।",
  "Is Futels AI free?": "Futels AI কি বিনামূল্যে?",
  "Futels AI is in early access and free to try. Check important answers before you use them, because AI can make mistakes.":
    "Futels AI এখন আর্লি অ্যাক্সেসে, বিনামূল্যে চালিয়ে দেখা যায়। AI ভুল করতে পারে, তাই জরুরি উত্তর ব্যবহারের আগে যাচাই করে নিন।",
  "How do I get help with my account?": "অ্যাকাউন্ট নিয়ে সাহায্য পাব কীভাবে?",
  "Use the contact page and choose “Help with my account”, or email support@futels.tech from the address you signed up with.":
    "যোগাযোগ পেজে গিয়ে “অ্যাকাউন্টে সাহায্য” বেছে নিন, অথবা যে ইমেইল দিয়ে অ্যাকাউন্ট খুলেছেন সেখান থেকে support@futels.tech-এ লিখুন।",

  // ---- founder
  "Fuyad Hassan": "ফুয়াদ হাসান",
  "Founder & CEO": "প্রতিষ্ঠাতা ও সিইও",
  "BSc in Software Engineering, Metropolitan University, Bangladesh": "সফটওয়্যার ইঞ্জিনিয়ারিংয়ে বিএসসি, মেট্রোপলিটন ইউনিভার্সিটি, বাংলাদেশ",
  "Founded Futels Technology to build small, sharp software for the way people actually work, starting with tools for schools, farmers and freelancers. A full-stack and machine-learning developer who builds every Futels product from design to deployment.":
    "মানুষ আসলে যেভাবে কাজ করে, তার জন্য ছোট আর কাজের সফটওয়্যার বানাতে Futels Technology প্রতিষ্ঠা করেছেন, শুরু স্কুল, কৃষক ও ফ্রিল্যান্সারদের টুল দিয়ে। ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, যিনি ডিজাইন থেকে চালু পর্যন্ত Futels-এর প্রতিটি পণ্য তৈরি করেন।",
  "Fuyad Hassan is the founder and CEO of Futels Technology, a software company in Bangladesh. Fuyad Hassan is a full-stack and machine-learning developer who builds every Futels product, from design to deployment.":
    "ফুয়াদ হাসান বাংলাদেশের সফটওয়্যার কোম্পানি Futels Technology-এর প্রতিষ্ঠাতা ও সিইও। তিনি একজন ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, যিনি ডিজাইন থেকে চালু পর্যন্ত Futels-এর প্রতিটি পণ্য তৈরি করেন।",
  "Role": "পদ",
  "Education": "শিক্ষা",
  "Based in": "অবস্থান",
  "Bangladesh": "বাংলাদেশ",
  "Why Futels": "কেন Futels",
  "What Fuyad Hassan builds at Futels": "Futels-এ ফুয়াদ হাসান যা তৈরি করছেন",
  "Chat, business writing, to-do lists from client feedback, and exam questions, in Bangla and English.":
    "বাংলা ও ইংরেজিতে চ্যাট, ব্যবসার লেখা, ক্লায়েন্টের মতামত থেকে করণীয় তালিকা, আর পরীক্ষার প্রশ্ন।",
  "Tools for coaching centres and schools to run classes and track students.": "কোচিং সেন্টার ও স্কুলের জন্য ক্লাস চালানো আর শিক্ষার্থীর খোঁজ রাখার টুল।",
  "A farmer app with a rice-leaf disease checker that works in the browser.": "কৃষকের অ্যাপ, যাতে ব্রাউজারেই ধানপাতার রোগ যাচাই করা যায়।",
  "Custom websites and apps built for other businesses.": "অন্য ব্যবসার জন্য বানানো ওয়েবসাইট ও অ্যাপ।",
  "Earlier projects, including a campus app and a live bus tracker, are on the": "আগের প্রজেক্ট, যেমন একটি ক্যাম্পাস অ্যাপ আর লাইভ বাস ট্র্যাকার, দেখুন",
  "Work page": "আমাদের কাজ পেজে",
  "Work with Futels": "Futels-এর সাথে কাজ করুন",
  "Need a website or an app? Tell us what you need and we’ll tell you the cost and how long it takes.":
    "ওয়েবসাইট বা অ্যাপ দরকার? কী চান জানান, আমরা খরচ আর কত সময় লাগবে তা জানাব।",
  "Or write to": "অথবা লিখুন",

  // ---- work
  "Things we’ve built.": "আমরা যা বানিয়েছি।",
  "Futels is new, so this is the work its founder, Fuyad Hassan, built before Futels: campus apps that are in use, and machine-learning projects from university. Client projects will appear here as they ship, with each client’s permission.":
    "Futels নতুন, তাই এখানে আছে এর প্রতিষ্ঠাতা ফুয়াদ হাসানের Futels-এর আগের কাজ: ব্যবহৃত হচ্ছে এমন ক্যাম্পাস অ্যাপ, আর বিশ্ববিদ্যালয়ের মেশিন লার্নিং প্রজেক্ট। ক্লায়েন্টের প্রজেক্ট চালু হলে, প্রত্যেক ক্লায়েন্টের অনুমতি নিয়ে এখানে দেখানো হবে।",
  "More, including earlier coursework, on the": "আগের কোর্সের কাজসহ আরও দেখুন",
  "founder’s portfolio": "প্রতিষ্ঠাতার পোর্টফোলিওতে",
  "Need a website or an app?": "ওয়েবসাইট বা অ্যাপ দরকার?",
  "Futels Developer builds websites, web apps and mobile apps for businesses. Tell us what you need and we’ll tell you the cost and how long it takes.":
    "Futels Developer ব্যবসার জন্য ওয়েবসাইট, ওয়েব অ্যাপ ও মোবাইল অ্যাপ বানায়। কী দরকার জানান, আমরা খরচ আর কত সময় লাগবে তা জানাব।",
  "Built with": "যা দিয়ে বানানো",
  "Live": "চালু",
  "Code": "কোড",
  "Campus app for the founder's university": "প্রতিষ্ঠাতার বিশ্ববিদ্যালয়ের ক্যাম্পাস অ্যাপ",
  "A campus app for Android and the web: notices, events, class reminders, a live bus map, and MU AI, an assistant that finds past exam papers when you ask for them. The bus map is open to everyone; everything else needs a student email.":
    "অ্যান্ড্রয়েড ও ওয়েবের জন্য ক্যাম্পাস অ্যাপ: নোটিশ, ইভেন্ট, ক্লাসের রিমাইন্ডার, লাইভ বাস ম্যাপ, আর MU AI, যা চাইলে আগের পরীক্ষার প্রশ্ন খুঁজে দেয়। বাস ম্যাপ সবার জন্য খোলা; বাকি সবকিছুর জন্য শিক্ষার্থীর ইমেইল লাগে।",
  "Class reminders as web push notifications, sent on time in Bangladesh time": "বাংলাদেশ সময় মেনে ঠিক সময়ে ক্লাসের রিমাইন্ডার নোটিফিকেশন",
  "Student-only access checked by the database itself, not just the app": "শুধু শিক্ষার্থীরা ঢুকতে পারবেন, তা যাচাই করে ডেটাবেস নিজেই, শুধু অ্যাপ নয়",
  "An AI assistant that searches and reads uploaded exam papers": "আপলোড করা প্রশ্নপত্র খুঁজে পড়ে দেয় এমন AI সহকারী",
  "Open the web app": "ওয়েব অ্যাপ খুলুন",
  "Campus bus tracker": "ক্যাম্পাস বাস ট্র্যাকার",
  "Drivers share their location from a phone app, and students see each bus on a live map. One Flutter codebase builds the passenger, driver and admin apps, plus a web version of the passenger app.":
    "চালকেরা ফোনের অ্যাপ থেকে অবস্থান জানান, আর শিক্ষার্থীরা লাইভ ম্যাপে প্রতিটি বাস দেখেন। একটি Flutter কোড থেকেই যাত্রী, চালক ও অ্যাডমিন অ্যাপ, সাথে যাত্রী অ্যাপের ওয়েব সংস্করণ তৈরি হয়।",
  "Three Android apps from one codebase": "একই কোড থেকে তিনটি অ্যান্ড্রয়েড অ্যাপ",
  "Live positions over Supabase Realtime": "Supabase Realtime দিয়ে বাসের সরাসরি অবস্থান",
  "Open the live map": "লাইভ ম্যাপ খুলুন",
  "Built with a classmate": "সহপাঠীর সাথে বানানো",
  "A Flask web app that uses spaCy to find people, organisations, dates and more in any text and highlight them, with a JSON API and a Docker setup.":
    "একটি Flask ওয়েব অ্যাপ, যা spaCy দিয়ে যেকোনো লেখায় মানুষ, প্রতিষ্ঠান, তারিখ ইত্যাদি খুঁজে চিহ্নিত করে; সাথে JSON API ও Docker সেটআপ।",
  "Code on GitHub": "GitHub-এ কোড",
  "Machine-learning project": "মেশিন লার্নিং প্রজেক্ট",
  "A machine-learning model that classifies news articles as real or fake.": "একটি মেশিন লার্নিং মডেল, যা খবরটি আসল না ভুয়া তা চিহ্নিত করে।",
  "Website": "ওয়েবসাইট",
  "A resource hub for student life: a static website, deployed on GitHub Pages.": "শিক্ষার্থী জীবনের দরকারি তথ্যের একটি ওয়েবসাইট, GitHub Pages-এ চালু।",
  "Visit the site": "সাইটটি দেখুন",
  "Machine learning": "মেশিন লার্নিং",

  // ---- Futels Web
  "Websites that work on every screen, load fast and get found.": "যে ওয়েবসাইট সব স্ক্রিনে ঠিকমতো চলে, দ্রুত লোড হয় আর খুঁজে পাওয়া যায়।",
  "Services for the website you already have. Send us the link and tell us what isn’t working: we’ll tell you what we’d change, what it costs and how long it takes.":
    "আপনার বর্তমান ওয়েবসাইটের জন্য সেবা। লিংক পাঠিয়ে জানান কী ঠিকমতো কাজ করছে না: আমরা জানাব কী বদলাব, কত খরচ আর কত সময় লাগবে।",
  "What we do": "আমরা যা করি",
  "Responsive design": "রেসপন্সিভ ডিজাইন",
  "Your site looks right and is easy to use on phones, tablets and computers.": "আপনার সাইট ফোন, ট্যাবলেট ও কম্পিউটারে ঠিকমতো দেখায় আর সহজে ব্যবহার করা যায়।",
  "Fix layouts that break or overflow on small screens": "ছোট স্ক্রিনে ভেঙে যাওয়া বা বাইরে চলে যাওয়া লেআউট ঠিক করা",
  "Readable text and buttons big enough to tap": "পড়ার মতো লেখা, আর আঙুলে চাপার মতো বড় বোতাম",
  "Checked at real phone, tablet and desktop sizes": "আসল ফোন, ট্যাবলেট ও কম্পিউটারের মাপে যাচাই",
  "Speed optimisation": "গতি বাড়ানো",
  "Pages that open quickly, even on a slow mobile connection.": "ধীর মোবাইল ইন্টারনেটেও দ্রুত খোলে এমন পেজ।",
  "Smaller images, fonts and scripts": "ছোট আকারের ছবি, ফন্ট ও স্ক্রিপ্ট",
  "Caching and loading only what each page needs": "ক্যাশিং, আর প্রতিটি পেজে শুধু যা দরকার তা-ই লোড করা",
  "Core Web Vitals measured before and after": "আগে ও পরে Core Web Vitals মাপা",
  "SEO": "SEO",
  "Help search engines find, understand and show your pages.": "সার্চ ইঞ্জিন যেন আপনার পেজ খুঁজে পায়, বোঝে আর দেখায়।",
  "Page titles, descriptions and headings that match what people search": "মানুষ যা খোঁজে তার সাথে মিলিয়ে পেজের শিরোনাম, বিবরণ ও হেডিং",
  "Sitemap, structured data and Google Search Console set up": "সাইটম্যাপ, স্ট্রাকচার্ড ডেটা আর Google Search Console সেটআপ",
  "Google Business Profile for local businesses": "স্থানীয় ব্যবসার জন্য Google Business Profile",
  "Analytics": "অ্যানালিটিক্স",
  "Know how many people visit, where they come from and what they do.": "কতজন আসে, কোথা থেকে আসে আর কী করে, তা জানুন।",
  "Google Analytics 4, or a privacy-friendly alternative": "Google Analytics 4, অথবা গোপনীয়তা রক্ষা করে এমন বিকল্প",
  "Track the actions that matter: enquiries, calls, orders": "জরুরি কাজগুলোর হিসাব: জিজ্ঞাসা, কল, অর্ডার",
  "A simple dashboard you can read without help": "কারো সাহায্য ছাড়াই পড়া যায় এমন সহজ ড্যাশবোর্ড",
  "Need a new website or app built? That’s": "নতুন ওয়েবসাইট বা অ্যাপ বানাতে চান? সেটা",
  ": tell us what you need and we’ll quote the cost and the time.": "-এর কাজ: কী দরকার জানান, আমরা খরচ আর সময় জানাব।",
  "How it works": "যেভাবে কাজ হয়",
  "Send us your website": "আপনার ওয়েবসাইট পাঠান",
  "The link, and what you'd like to be better: more enquiries, faster pages, showing up on Google.": "লিংক, আর কী ভালো করতে চান: বেশি জিজ্ঞাসা, দ্রুত পেজ, গুগলে আসা।",
  "We look and reply": "আমরা দেখে উত্তর দিই",
  "What we'd change and why, the cost and how long it takes. You decide whether to go ahead.": "কী বদলাব আর কেন, কত খরচ আর কত সময়। এগোবেন কিনা আপনি ঠিক করবেন।",
  "We do the work": "আমরা কাজ করি",
  "Changes are made and checked on phones and computers before anything goes live.": "কিছু চালু হওয়ার আগে পরিবর্তনগুলো ফোন ও কম্পিউটারে যাচাই করা হয়।",
  "We show the difference": "আমরা পার্থক্য দেখাই",
  "Speed, search and visitor numbers from before and after, so you can see what changed.": "আগে ও পরের গতি, সার্চ আর ভিজিটরের সংখ্যা, যাতে দেখতে পান কী বদলেছে।",
  "One promise we won’t make: first place on Google. No one can promise that honestly. We fix what holds a site back and show you the numbers before and after.":
    "একটা প্রতিশ্রুতি আমরা দেব না: গুগলে প্রথম স্থান। সৎভাবে কেউ তা দিতে পারে না। সাইট যেসব কারণে পিছিয়ে আছে আমরা তা ঠিক করি, আর আগে-পরের সংখ্যা দেখাই।",
  "Want your website looked at?": "আপনার ওয়েবসাইট দেখাতে চান?",
  "Email us the link and what you’d like to improve. To see what we’ve built, look at": "লিংক আর কী উন্নত করতে চান তা ইমেইল করুন। আমরা কী বানিয়েছি দেখতে চাইলে দেখুন",
  "past work": "আগের কাজ",

  // ---- contact
  "Need a website or app built, want to fix the one you have, or have a question about a Futels product? Tell us below and we’ll get back to you ourselves.":
    "ওয়েবসাইট বা অ্যাপ বানাতে চান, বর্তমানটি ঠিক করতে চান, বা Futels-এর কোনো পণ্য নিয়ে প্রশ্ন আছে? নিচে লিখুন, আমরা নিজেরাই উত্তর দেব।",
  "Thanks, your message is on its way.": "ধন্যবাদ, আপনার বার্তা পৌঁছে যাচ্ছে।",
  "We read every message ourselves and will reply by email. You can also write to us at": "আমরা প্রতিটি বার্তা নিজেরা পড়ি এবং ইমেইলে উত্তর দেব। চাইলে সরাসরিও লিখতে পারেন",
  "Your name": "আপনার নাম",
  "Email": "ইমেইল",
  "What is it about?": "কী বিষয়ে?",
  "Choose one": "একটি বেছে নিন",
  "Business or school": "ব্যবসা বা স্কুলের নাম",
  "(optional)": "(ঐচ্ছিক)",
  "Message": "বার্তা",
  "What do you need, and by when? Links to your current website or examples you like help too.": "কী দরকার, আর কবের মধ্যে? বর্তমান ওয়েবসাইটের লিংক বা পছন্দের উদাহরণ দিলেও সুবিধা হয়।",
  "Sending…": "পাঠানো হচ্ছে…",
  "Send message": "বার্তা পাঠান",
  "We use your details only to reply. See our": "আপনার তথ্য শুধু উত্তর দিতে ব্যবহার করি। দেখুন আমাদের",
  "privacy policy": "গোপনীয়তা নীতি",
  "For projects, support and anything else.": "প্রজেক্ট, সহায়তা বা অন্য যেকোনো বিষয়ে।",
  "Security": "নিরাপত্তা",
  "Found a security problem? See": "নিরাপত্তার কোনো সমস্যা পেয়েছেন? দেখুন",
  "how to report it": "কীভাবে জানাবেন",
  "Where we are": "আমরা কোথায়",
  "Futels Technology is based in Bangladesh and works with clients online.": "Futels Technology বাংলাদেশে অবস্থিত, আর ক্লায়েন্টের সাথে অনলাইনে কাজ করে।",
  "Follow Futels": "Futels-কে ফলো করুন",
  "What happens next": "এরপর কী হবে",
  "We read it": "আমরা পড়ি",
  "A person at Futels reads every message. No bots, no ticket queue.": "Futels-এর একজন মানুষ প্রতিটি বার্তা পড়েন। কোনো বট নেই, টিকিটের লাইনও নেই।",
  "We ask what we need": "দরকারি প্রশ্ন করি",
  "For a project, we may ask a few questions about what it should do and when you need it.": "প্রজেক্টের জন্য কী কী করতে হবে আর কবে দরকার, তা নিয়ে কয়েকটি প্রশ্ন করতে পারি।",
  "You get a clear answer": "পরিষ্কার উত্তর পান",
  "For projects, a written quote with the cost and the time it takes, before any work starts.": "প্রজেক্টের ক্ষেত্রে, কাজ শুরুর আগেই খরচ আর সময়সহ লিখিত কোটেশন।",
  "A new website or app": "নতুন ওয়েবসাইট বা অ্যাপ",
  "Improve my current website": "বর্তমান ওয়েবসাইট উন্নত করা",
  "A Futels product": "Futels-এর কোনো পণ্য",
  "A security check": "নিরাপত্তা যাচাই",
  "Help with my account": "অ্যাকাউন্টে সাহায্য",
  "Something else": "অন্য কিছু",

  // ---- form messages (from the server actions)
  "Too many tries. Please wait a minute and try again.": "অনেকবার চেষ্টা হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  "That email doesn't look right. Mind checking it?": "ইমেইলটি ঠিক মনে হচ্ছে না। একটু দেখে নেবেন?",
  "Something went wrong on our side. Please try again, or email support@futels.tech.": "আমাদের দিকে কোনো সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা support@futels.tech-এ ইমেইল করুন।",
  "Too many messages. Please wait a minute and try again.": "অনেক বার্তা পাঠানো হয়েছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  "Please tell us your name.": "অনুগ্রহ করে আপনার নাম লিখুন।",
  "That name is too long.": "নামটি অনেক লম্বা।",
  "Please pick what your message is about.": "অনুগ্রহ করে বার্তার বিষয় বেছে নিন।",
  "That business name is too long.": "ব্যবসার নামটি অনেক লম্বা।",
  "Please write a little more so we can help.": "সাহায্য করতে পারার জন্য আরেকটু বিস্তারিত লিখুন।",
  "Please keep your message under 5,000 characters.": "বার্তাটি ৫,০০০ অক্ষরের মধ্যে রাখুন।",
  "Please check the form and try again.": "ফর্মটি দেখে আবার চেষ্টা করুন।",

  // ---- news
  "What’s new at Futels.": "Futels-এ নতুন কী।",
  "Launches, updates and plans from Futels Technology, newest first.": "Futels Technology-এর নতুন পণ্য, হালনাগাদ আর পরিকল্পনা, নতুনগুলো আগে।",
  "All news": "সব খবর",
  "By": "লিখেছেন",
  "Futels AI": "Futels AI",
  "Futels Education": "Futels Education",
  "Futels Agriculture": "Futels Agriculture",
  "Futels Finance": "Futels Finance",
  "Accounts": "অ্যাকাউন্ট",
  "Futels Finance will use licensed payment gateways": "Futels Finance লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ে ব্যবহার করবে",
  "Futels Finance is planned as invoice and payment software for businesses, built on licensed Bangladeshi payment gateways such as SSLCommerz.":
    "Futels Finance পরিকল্পনা করা হয়েছে ব্যবসার জন্য ইনভয়েস ও পেমেন্ট সফটওয়্যার হিসেবে, যা চলবে SSLCommerz-এর মতো বাংলাদেশের লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়েতে।",
  "Futels Finance is the part of Futels that will help businesses send invoices and take payments online. It is still planned, not built.":
    "Futels Finance হলো Futels-এর সেই অংশ, যা ব্যবসাকে অনলাইনে ইনভয়েস পাঠাতে আর টাকা নিতে সাহায্য করবে। এটি এখনো পরিকল্পনায় আছে, তৈরি হয়নি।",
  "We decided how it will work: payments will go through licensed payment gateways in Bangladesh, such as SSLCommerz, which handle cards and mobile wallets. Futels will never hold customers' money itself.":
    "এটি কীভাবে কাজ করবে তা আমরা ঠিক করেছি: পেমেন্ট যাবে SSLCommerz-এর মতো বাংলাদেশের লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ে দিয়ে, যারা কার্ড ও মোবাইল ওয়ালেট সামলায়। Futels কখনো নিজের কাছে গ্রাহকের টাকা রাখবে না।",
  "Our Trust, Privacy and Terms pages now describe this plan. We will announce Futels Finance here when it opens.":
    "আমাদের আস্থা, গোপনীয়তা ও শর্তাবলির পেজে এখন এই পরিকল্পনা লেখা আছে। Futels Finance চালু হলে এখানে জানাব।",
  "Read how we protect payments": "আমরা কীভাবে পেমেন্ট সুরক্ষিত রাখি পড়ুন",
  "A new rice leaf checker, trained on photos from real fields": "নতুন ধানপাতা যাচাই, আসল মাঠের ছবিতে প্রশিক্ষিত",
  "The photo check in the ফসলবন্ধু farmer app has a new version, trained with photos taken in rice fields instead of only lab photos. It is still a test version.":
    "ফসলবন্ধু কৃষক অ্যাপের ছবি যাচাইয়ের নতুন সংস্করণ এসেছে, যা শুধু ল্যাবের ছবি নয়, ধানক্ষেতে তোলা ছবি দিয়েও প্রশিক্ষিত। এটি এখনো পরীক্ষামূলক সংস্করণ।",
  "ফসলবন্ধু, the Bangla farmer app from Futels Agriculture, can look at a photo of a rice leaf and suggest which common disease it might have.":
    "Futels Agriculture-এর বাংলা কৃষক অ্যাপ ফসলবন্ধু ধানপাতার ছবি দেখে বলতে পারে পাতায় কোন সাধারণ রোগ থাকতে পারে।",
  "The first version learned mostly from clean photos taken in a lab, and it did poorly on photos taken by farmers in the field. The new version was trained with real field photos, and it does much better on them in our own tests.":
    "প্রথম সংস্করণ বেশিরভাগ শিখেছিল ল্যাবে তোলা পরিষ্কার ছবি থেকে, তাই মাঠে কৃষকের তোলা ছবিতে ভালো কাজ করত না। নতুন সংস্করণ আসল মাঠের ছবি দিয়ে প্রশিক্ষিত, আর আমাদের নিজস্ব পরীক্ষায় সেসব ছবিতে অনেক ভালো করছে।",
  "It is still a test version and it can be wrong. The app says so, and farmers should confirm a disease with a local agriculture officer before spending money on treatment.":
    "এটি এখনো পরীক্ষামূলক, ভুলও হতে পারে। অ্যাপেও তা বলা আছে; চিকিৎসায় টাকা খরচের আগে কৃষকদের স্থানীয় কৃষি কর্মকর্তার কাছ থেকে রোগ নিশ্চিত হয়ে নেওয়া উচিত।",
  "Open ফসলবন্ধু": "ফসলবন্ধু খুলুন",
  "One Futels account for every app": "সব অ্যাপের জন্য একটি Futels অ্যাকাউন্ট",
  "Futels accounts now run on one sign-in system, built so the same account works across every Futels app, with two-step login.":
    "Futels অ্যাকাউন্ট এখন একটি সাইন-ইন ব্যবস্থায় চলে, যাতে একই অ্যাকাউন্ট দিয়ে Futels-এর সব অ্যাপ চালানো যায়, ২-ধাপ লগইনসহ।",
  "Futels accounts now run on one sign-in system, so one account can be used across futels.com and the Futels apps instead of a separate login for each.":
    "Futels অ্যাকাউন্ট এখন একটি সাইন-ইন ব্যবস্থায় চলে, তাই আলাদা আলাদা লগইনের বদলে একটি অ্যাকাউন্টেই futels.com আর Futels-এর অ্যাপগুলো ব্যবহার করা যায়।",
  "You can sign in with an email address, and turn on two-step login with an authenticator app in Account and security.":
    "ইমেইল ঠিকানা দিয়ে সাইন ইন করা যায়, আর Account and security-তে অথেনটিকেটর অ্যাপ দিয়ে ২-ধাপ লগইন চালু করা যায়।",
  "Sign-in is handled by Clerk, a company that specialises in secure logins, so Futels never sees your password.":
    "সাইন-ইন সামলায় নিরাপদ লগইনে বিশেষজ্ঞ প্রতিষ্ঠান Clerk, তাই Futels কখনো আপনার পাসওয়ার্ড দেখে না।",
  "Create an account": "অ্যাকাউন্ট খুলুন",
  "ফসলবন্ধু, a Bangla app for rice farmers, is online": "ধানচাষিদের বাংলা অ্যাপ ফসলবন্ধু এখন অনলাইনে",
  "The first Futels Agriculture app is online: local weather, a guide to common rice diseases and a crop price notebook, all in Bangla.":
    "Futels Agriculture-এর প্রথম অ্যাপ অনলাইনে এসেছে: স্থানীয় আবহাওয়া, ধানের সাধারণ রোগের গাইড আর ফসলের দামের খাতা, সবই বাংলায়।",
  "ফসলবন্ধু (Fosolbondhu) is a free Bangla app for rice farmers from Futels Agriculture. It opens in the browser on any phone, with nothing to install.":
    "ফসলবন্ধু Futels Agriculture-এর তৈরি ধানচাষিদের জন্য বিনামূল্যের বাংলা অ্যাপ। যেকোনো ফোনের ব্রাউজারেই খোলে, কিছু ইনস্টল করতে হয় না।",
  "It shows the weather for the farmer's own union or ward, explains the common rice diseases with pictures and what to do about each, and keeps a simple notebook of crop prices.":
    "এটি কৃষকের নিজের ইউনিয়ন বা ওয়ার্ডের আবহাওয়া দেখায়, ছবিসহ ধানের সাধারণ রোগ আর প্রতিটিতে কী করতে হবে তা বোঝায়, আর ফসলের দামের একটি সহজ খাতা রাখে।",
  "It is an early version. We are working with farmers to learn what helps most in the field.": "এটি প্রাথমিক সংস্করণ। মাঠে কোনটা সবচেয়ে কাজে লাগে, তা জানতে আমরা কৃষকদের সাথে কাজ করছি।",
  "Futels AI opens in early access": "Futels AI আর্লি অ্যাক্সেসে চালু",
  "Futels AI is online with four tools in Bangla and English: a chat assistant, a business writer, a client-feedback to-do maker and an exam question maker.":
    "Futels AI বাংলা ও ইংরেজিতে চারটি টুল নিয়ে অনলাইনে: চ্যাট সহকারী, ব্যবসার লেখক, ক্লায়েন্টের মতামত থেকে করণীয় তালিকা, আর পরীক্ষার প্রশ্ন তৈরির টুল।",
  "Futels AI is a set of small AI tools for everyday work in Bangla and English, free to try in early access.":
    "Futels AI হলো বাংলা ও ইংরেজিতে প্রতিদিনের কাজের জন্য কয়েকটি ছোট AI টুল, আর্লি অ্যাক্সেসে বিনামূল্যে চালিয়ে দেখা যায়।",
  "Chat answers questions and helps you plan and write. Business writer drafts Facebook posts, product descriptions and customer replies from the facts you give. Feedback to To-do turns a long client message thread into a clear list of who does what. Exam question maker writes multiple-choice questions with answers, from Class 1 to admission tests.":
    "চ্যাট প্রশ্নের উত্তর দেয় আর পরিকল্পনা ও লেখায় সাহায্য করে। ব্যবসার লেখক আপনার দেওয়া তথ্য থেকে ফেসবুক পোস্ট, পণ্যের বিবরণ আর গ্রাহকের উত্তর লিখে দেয়। ফিডব্যাক থেকে করণীয় ক্লায়েন্টের লম্বা বার্তাকে কে কী করবে তার পরিষ্কার তালিকায় বদলায়। পরীক্ষার প্রশ্ন টুল প্রথম শ্রেণি থেকে ভর্তি পরীক্ষা পর্যন্ত উত্তরসহ বহুনির্বাচনী প্রশ্ন বানায়।",
  "Chats stay in your own browser. AI can make mistakes, so check important answers before you use them.":
    "চ্যাট আপনার নিজের ব্রাউজারেই থাকে। AI ভুল করতে পারে, তাই জরুরি উত্তর ব্যবহারের আগে যাচাই করে নিন।",
  "Futels Education: the first version for coaching centres": "Futels Education: কোচিং সেন্টারের জন্য প্রথম সংস্করণ",
  "The first version of Futels Education is online as a working demo: attendance, monthly fees with receipts and exam results, on a phone.":
    "Futels Education-এর প্রথম সংস্করণ কার্যকর ডেমো হিসেবে অনলাইনে: ফোনেই হাজিরা, রসিদসহ মাসিক বেতন আর পরীক্ষার ফলাফল।",
  "Futels Education is software for schools, madrasas, tutors and coaching centres that still run on register books and spreadsheets.":
    "Futels Education সেই স্কুল, মাদ্রাসা, টিউটর ও কোচিং সেন্টারের জন্য সফটওয়্যার, যারা এখনো খাতা আর স্প্রেডশিটে চলে।",
  "The first version covers the daily work: classes and students, attendance in a few taps, monthly fees with numbered receipts, and exam results with ranks and grades.":
    "প্রথম সংস্করণে আছে প্রতিদিনের কাজ: ক্লাস ও শিক্ষার্থী, কয়েক ট্যাপে হাজিরা, নম্বরসহ রসিদে মাসিক বেতন, আর মেধাক্রম ও গ্রেডসহ পরীক্ষার ফলাফল।",
  "It is a working demo with sample data for now. We are preparing a pilot with a small number of real centres before it opens to everyone.":
    "আপাতত এটি নমুনা তথ্যসহ কার্যকর ডেমো। সবার জন্য খোলার আগে অল্প কয়েকটি আসল সেন্টারে পাইলটের প্রস্তুতি নিচ্ছি।",
  "Futels Technology is founded": "Futels Technology-এর যাত্রা শুরু",
  "Fuyad Hassan started Futels Technology in Bangladesh to build simple software for everyday work, in Bangla and English.":
    "বাংলা ও ইংরেজিতে প্রতিদিনের কাজের সহজ সফটওয়্যার বানাতে ফুয়াদ হাসান বাংলাদেশে Futels Technology শুরু করেন।",
  "Futels Technology (Futels, short for Future Intelligence Tools) started in September 2026 in Bangladesh.":
    "Futels Technology (Futels, যা Future Intelligence Tools-এর সংক্ষেপ) ২০২৬ সালের সেপ্টেম্বরে বাংলাদেশে শুরু হয়।",
  "The idea is simple: build small, clear software for the everyday work of schools, farmers and small businesses, in Bangla and English, and build websites and apps for businesses that need them.":
    "ভাবনাটা সহজ: স্কুল, কৃষক আর ছোট ব্যবসার প্রতিদিনের কাজের জন্য বাংলা ও ইংরেজিতে ছোট ও পরিষ্কার সফটওয়্যার বানানো, আর যে ব্যবসার দরকার তাদের জন্য ওয়েবসাইট ও অ্যাপ বানানো।",
  "Futels was founded by Fuyad Hassan, a software engineering student and full-stack and machine-learning developer.":
    "Futels প্রতিষ্ঠা করেন ফুয়াদ হাসান, একজন সফটওয়্যার ইঞ্জিনিয়ারিংয়ের শিক্ষার্থী এবং ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার।",
  "About the founder": "প্রতিষ্ঠাতা সম্পর্কে",
};
