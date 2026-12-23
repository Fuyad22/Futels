// Bangla for the public site, keyed by the exact English text used in the pages.
// Anything missing here shows in English, so a new sentence never breaks a page.
// Write it the way people talk: short sentences, everyday words, "আপনি". Product and
// technology names (Futels AI, Flutter, SEO…) stay in English, as people see them in apps.
// Check coverage: node scripts/bangla-missing.mjs . --missing (tech names and the hidden Approvals text stay English on purpose).

export const BN: Record<string, string> = {
  // ---- Futels Climate (the page's own words are in lib/climate/copy.ts)
  "Weather for every union, and the climate of all 64 districts.": "প্রতিটি ইউনিয়নের আবহাওয়া, আর ৬৪ জেলার জলবায়ু।",
  "Free books, Bangla classics, research and theses.": "ফ্রি বই, বাংলা ক্লাসিক, গবেষণা আর থিসিস।",
  "Find any book and read the free ones right here: Bangla classics, research papers and theses from around the world, and NCTB school textbooks. Free, no account.": "যেকোনো বই খুঁজুন, ফ্রি বইগুলো এখানেই পড়ুন: বাংলা ক্লাসিক, সারা বিশ্বের গবেষণাপত্র আর থিসিস, আর NCTB পাঠ্যবই। ফ্রি, অ্যাকাউন্ট লাগে না।",
  "See Futels Library": "Futels Library দেখুন",
  "Right now’s weather and the next 7 days for your own union, updating by itself, and all 64 districts on one map with their climate since 1981. Free.":
    "আপনার নিজের ইউনিয়নের এখনকার আবহাওয়া আর আগামী ৭ দিন, নিজে থেকেই আপডেট হয়। সাথে এক ম্যাপে ৬৪ জেলা, আর ১৯৮১ থেকে তাদের জলবায়ু। ফ্রি।",
  "See Futels Climate": "Futels Climate দেখুন",
  // ---- menu, footer, shared
  "Futels home": "Futels হোম",
  "Primary": "মূল মেনু",
  "Product": "আমাদের অ্যাপ",
  "Products": "আমাদের অ্যাপ",
  "All products": "সব অ্যাপ দেখুন",
  "Software for everyday work.": "দৈনন্দিন কাজের জন্য সফটওয়্যার।",
  "Log in": "লগ ইন",
  "Dashboard": "ড্যাশবোর্ড",
  "Contact us": "যোগাযোগ করুন",
  "Contact": "যোগাযোগ",
  "Open menu": "মেনু খুলুন",
  "Close menu": "মেনু বন্ধ করুন",
  "Futels on social media": "সোশ্যাল মিডিয়ায় Futels",
  "Footer": "নিচের মেনু",
  "Privacy": "গোপনীয়তা",
  "Terms": "শর্ত",
  "Refunds": "টাকা ফেরত",
  "Made in Bangladesh": "বাংলাদেশে তৈরি",
  "Finance": "Finance",
  "Store": "স্টোর",
  "Help guides": "সাহায্য ও গাইড",
  "Developers": "ডেভেলপারদের জন্য",
  "Guides": "গাইড",
  "Upcoming": "আসছে",
  "Work": "আমাদের কাজ",
  "News": "খবর",
  "Approach": "যেভাবে কাজ করি",
  "Team": "আমরা কারা",
  "FAQ": "প্রশ্ন-উত্তর",
  "Company": "কোম্পানি",
  "Founder": "প্রতিষ্ঠাতা",
  "Trust": "নিরাপত্তা",
  "Trust & security": "আস্থা ও নিরাপত্তা",
  "Privacy policy": "গোপনীয়তা নীতি",
  "Terms of service": "ব্যবহারের শর্ত",
  "Refund policy": "টাকা ফেরতের নিয়ম",
  "Report a vulnerability": "নিরাপত্তা সমস্যা জানান",
  "Account": "অ্যাকাউন্ট",
  "Create account": "অ্যাকাউন্ট খুলুন",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",

  // ---- product statuses and products
  "Available": "চালু আছে",
  "In development": "তৈরি হচ্ছে",
  "Planned": "আসছে",
  "Taking projects": "কাজ নিচ্ছি",
  "Invoices and payments for small businesses.": "ছোট ব্যবসার বিল আর টাকা নেওয়ার ব্যবস্থা।",
  "Send invoices and get paid by card, bKash or Nagad, through trusted payment gateways like SSLCommerz. Your money never sits with Futels.":
    "বিল পাঠান, আর কার্ড, বিকাশ বা নগদে টাকা নিন, SSLCommerz-এর মতো নির্ভরযোগ্য পেমেন্ট গেটওয়ে দিয়ে। আপনার টাকা কখনো Futels-এর কাছে জমা থাকে না।",
  "Get notified": "চালু হলে জানান",
  "Ask, write and study in Bangla or English.": "বাংলা বা ইংরেজিতে প্রশ্ন করুন, লেখা তৈরি করুন, পড়া বুঝে নিন।",
  "Small AI helpers that save you time at work. For example, turn a long client chat into a clear to-do list.":
    "কাজের সময় বাঁচায় এমন ছোট AI সহকারী। যেমন, ক্লায়েন্টের লম্বা চ্যাট থেকে এক নিমেষে পরিষ্কার কাজের তালিকা।",
  "Try Futels AI": "Futels AI ব্যবহার করে দেখুন",
  "Courses, and tools for schools and coaching centres.": "কোর্স, আর স্কুল ও কোচিং সেন্টারের কাজের টুল।",
  "Free courses in Bangla, and easy tools for schools, madrasas, tutors and coaching centres: attendance, fees and exam results.":
    "বাংলায় বিনামূল্যের কোর্স, আর স্কুল, মাদ্রাসা, টিউটর ও কোচিং সেন্টারের জন্য সহজ টুল: হাজিরা, বেতন আর পরীক্ষার ফল।",
  "See Futels Education": "Futels Education দেখুন",
  "Custom software tools, made for your work.":
    "আপনার কাজের জন্য বানানো নিজস্ব সফটওয়্যার।",
  "Need a software tool made just for your business? Billing, stock, staff, reports or anything your team does by hand. Tell us how you work, and we’ll tell you the cost and the time before we start. After it’s live, an optional monthly care plan covers hosting and fixes.":
    "শুধু আপনার ব্যবসার জন্য একটা সফটওয়্যার লাগবে? বিল, স্টক, কর্মী, রিপোর্ট বা যে কাজ এখন হাতে করেন। কীভাবে কাজ করেন বলুন, কাজ শুরুর আগেই আমরা খরচ আর সময় জানিয়ে দেব। চালু হওয়ার পর চাইলে মাসিক কেয়ার প্ল্যানে হোস্টিং আর সমস্যা ঠিক করার কাজ আমরা দেখব।",
  "Start a project": "কাজ শুরু করুন",
  "See past work": "আগের কাজ দেখুন",
  "Make your website faster and easier to find.": "আপনার ওয়েবসাইটকে আরও দ্রুত আর সহজে খুঁজে পাওয়ার মতো করুন।",
  "Already have a website? We make it work on every phone, load faster and show up on Google, and help you see who visits.":
    "ওয়েবসাইট আছে? আমরা সেটা সব ফোনে ঠিকমতো চালাব, দ্রুত খোলাব, গুগলে খুঁজে পাওয়ার মতো করব, আর কারা আসছে তা দেখাব।",
  "See Futels Web services": "Futels Web-এর কাজ দেখুন",
  "Ask about your website": "আপনার ওয়েবসাইট নিয়ে কথা বলুন",
  "A Bangla app for farmers: weather, crop diseases, prices.": "কৃষকের বাংলা অ্যাপ: আবহাওয়া, ফসলের রোগ, দাম।",
  "A free Bangla app for farmers: local weather, a guide to rice diseases and a notebook for crop prices. Checking a leaf for disease from a photo is being tested.":
    "কৃষকের জন্য বিনামূল্যের বাংলা অ্যাপ: এলাকার আবহাওয়া, ধানের রোগ চেনার গাইড আর ফসলের দাম লেখার খাতা। পাতার ছবি তুলে রোগ চেনার সুবিধাটা এখন পরীক্ষা চলছে।",
  "See Futels Agriculture": "Futels Agriculture দেখুন",
  "Download the Android app (APK)": "অ্যান্ড্রয়েড অ্যাপ নামান (APK)",
  "We find and fix security holes.": "নিরাপত্তার ফাঁক খুঁজে ঠিক করি।",
  "We check websites and apps for security holes and help you fix them before someone else finds them.":
    "ওয়েবসাইট আর অ্যাপে নিরাপত্তার কোনো ফাঁক আছে কিনা আমরা দেখি, আর অন্য কেউ খুঁজে পাওয়ার আগেই তা ঠিক করতে সাহায্য করি।",
  "Get early access": "আগেভাগে পেতে চাই",

  // ---- homepage
  "Software company": "সফটওয়্যার কোম্পানি",
  "Software for": "দৈনন্দিন কাজের",
  "everyday work.": "জন্য সফটওয়্যার।",
  "Ready-to-use software for schools, farms and businesses, and AI that understands Bangla, trained for your work.":
    "স্কুল, কৃষি আর ব্যবসার জন্য তৈরি সফটওয়্যার, আর বাংলা বোঝে এমন AI, আপনার কাজের জন্য ট্রেনিং দেওয়া।",
  "See our products": "আমাদের অ্যাপগুলো দেখুন",
  "We’re a software company in Bangladesh, and we do two things. We build our own software products (SaaS), like Futels Education and Futels Finance. And we build and train AI models: Futels AI, which works in Bangla and English, and the rice disease checker for farmers are our own. If a business needs its own AI, we build that too.":
    "আমরা বাংলাদেশের একটি সফটওয়্যার কোম্পানি, আমাদের মূল কাজ দুটো। এক, নিজেদের সফটওয়্যার (SaaS) বানানো, যেমন Futels Education আর Futels Finance। দুই, AI মডেল বানানো আর ট্রেনিং দেওয়া: বাংলা-ইংরেজির Futels AI আর কৃষকের জন্য ধানের রোগ চেনার মডেল আমাদের নিজেদের বানানো। কোনো প্রতিষ্ঠানের নিজস্ব AI লাগলে, সেটাও আমরা বানিয়ে দিই।",
  "Our products": "আমাদের অ্যাপগুলো",
  "Services": "সেবা",
  "Sample data": "নমুনা তথ্য",
  "Some are ready to use today. Some are still being built. Each card tells you which.":
    "কিছু আজই ব্যবহার করতে পারবেন, কিছু এখনো তৈরি হচ্ছে। কোনটা কোন অবস্থায় আছে, কার্ডেই লেখা আছে।",
  "How we work": "যেভাবে কাজ করি",
  "Simple apps,": "সহজ অ্যাপ,",
  "easy to use.": "চালানোও সহজ।",
  "One job each.": "একটা অ্যাপ, একটা কাজ।",
  "Each app does one job well, so you can learn it in a few minutes.": "প্রতিটি অ্যাপ একটা কাজই ভালোভাবে করে, তাই কয়েক মিনিটেই শিখে ফেলবেন।",
  "Built with you.": "আপনাদের নিয়েই বানাই।",
  "We share early versions, listen to the people who use them and improve what they ask for.":
    "শুরুতেই অ্যাপ আপনাদের হাতে দিই, আপনাদের কথা শুনি, আর যা চান তা ঠিক করি।",
  "Nothing extra.": "বাড়তি কিছু নেই।",
  "If nobody uses a feature, we remove it. The apps stay fast and clear.": "কেউ ব্যবহার করে না এমন জিনিস আমরা সরিয়ে দিই। তাই অ্যাপ থাকে হালকা আর পরিষ্কার।",
  // ---- home redesign (Fable design path)
  "Get custom software": "নিজস্ব সফটওয়্যার বানিয়ে নিন",
  "Every app here can be used today. Some are early versions, and the card says so.":
    "এখানকার সব অ্যাপ আজই ব্যবহার করা যায়। কয়েকটা এখনো শুরুর সংস্করণ, কার্ডেই লেখা আছে।",
  "Learn more": "বিস্তারিত দেখুন",
  "Tells you if a message or link is a scam.": "মেসেজ বা লিংক প্রতারণা কি না, বলে দেয়।",
  "Tells you, in Bangla, if a message or link is a scam, and stops calls from numbers you block before they ring. Free, for Android.":
    "মেসেজ বা লিংক প্রতারণা কি না, বাংলায় বলে দেয়, আর ব্লক করা নম্বরের কল বাজার আগেই কেটে দেয়। ফ্রি, অ্যান্ড্রয়েডের জন্য।",
  "See Futels Shield": "Futels Shield দেখুন",
  "Map borders:": "মানচিত্রের সীমানা:",
  "Started Futels Technology to make simple, useful software for how people really work, beginning with schools, farmers and freelancers.":
    "মানুষের কাজে লাগে এমন সহজ সফটওয়্যার বানাতে ফুয়াদ Futels Technology শুরু করেছেন। শুরুটা স্কুল, কৃষক আর ফ্রিল্যান্সারদের দিয়ে।",
  "Need software, have a question, or want help with an app? Write to us.":
    "সফটওয়্যার লাগবে, কিছু জানতে চান, নাকি কোনো অ্যাপ নিয়ে সাহায্য দরকার? লিখে জানান।",
  "Only want news about new apps?": "শুধু নতুন অ্যাপের খবর চান?",
  "Sign up by email": "ইমেইল দিয়ে রাখুন",
  "Need software of your own?": "নিজের জন্য আলাদা সফটওয়্যার লাগবে?",
  "We build that too.": "সেটাও বানিয়ে দিই।",
  "If our ready-made apps don't fit your work, we can make software or AI just for your business.":
    "আমাদের তৈরি অ্যাপে আপনার কাজ না চললে, শুধু আপনার ব্যবসার জন্য সফটওয়্যার বা AI বানিয়ে দিতে পারি।",
  "September 2026": "সেপ্টেম্বর ২০২৬",
  "October 2026": "অক্টোবর ২০২৬",
  "November 2026": "নভেম্বর ২০২৬",
  "2026–09": "সেপ্টেম্বর ২০২৬",
  "2026–10": "অক্টোবর ২০২৬",
  "Products planned": "অ্যাপের পরিকল্পনা",
  "We planned Futels AI, Education, Developer, Agriculture and Security. Futels Developer started taking client projects.":
    "Futels AI, Education, Developer, Agriculture আর Security-এর পরিকল্পনা হলো। Futels Developer ক্লায়েন্টের কাজ নেওয়া শুরু করলো।",
  "Next": "সামনে",
  "Questions": "প্রশ্ন",
  "Questions people ask": "যা সবাই জানতে চান",
  "Talk to us.": "কথা বলুন আমাদের সাথে।",
  "Send us a message": "আমাদের লিখুন",
  "Payment": "পেমেন্ট",
  "Processing": "চলছে",
  "Card": "কার্ড",
  "Rice disease guide": "ধানের রোগ চেনার গাইড",

  // ---- homepage questions
  "Which Futels products can I use today?": "Futels-এর কোন অ্যাপগুলো এখন ব্যবহার করা যায়?",
  "All of them. Futels AI, Agriculture, Climate, Library and Shield are free. Futels Education is for schools and coaching centres: the first month is free, then it’s ৳1,000 a month, and it has free online courses too. Futels Security checks your website for free. With Futels Finance, Web and Developer, we do the work for you.":
    "সবগুলোই। Futels AI, Agriculture, Climate, Library আর Shield ফ্রি। Futels Education স্কুল আর কোচিং সেন্টারের জন্য: প্রথম মাস ফ্রি, এরপর মাসে ৳১,০০০, সাথে ফ্রি অনলাইন কোর্সও আছে। Futels Security ফ্রিতে আপনার ওয়েবসাইট দেখে দেয়। আর Futels Finance, Web আর Developer-এ কাজটা আমরাই করে দিই।",
  "Can Futels build something just for me?": "Futels কি শুধু আমার জন্য কিছু বানিয়ে দেবে?",
  "Yes. We build websites, web apps and mobile apps for businesses. Email support@futels.tech and tell us what you need and when you need it.":
    "হ্যাঁ। আমরা ব্যবসার জন্য ওয়েবসাইট, ওয়েব অ্যাপ আর মোবাইল অ্যাপ বানাই। কী লাগবে আর কবের মধ্যে লাগবে, লিখে পাঠান support@futels.tech-এ।",
  "How much does custom software cost?": "নিজস্ব সফটওয়্যার বানাতে কত খরচ?",
  "It depends on what it needs to do, so there’s no fixed price. Tell us about your project and we’ll send a written quote with the cost and the time, before any work starts. Asking is free. After it’s live, you can add a monthly care plan for hosting and fixes.":
    "কী কী কাজ করতে হবে তার ওপর নির্ভর করে, তাই কোনো বাঁধা দাম নেই। আপনার কাজটা কী বলুন, কাজ শুরুর আগেই খরচ আর সময় লিখে জানিয়ে দেব। জিজ্ঞেস করতে কোনো টাকা লাগে না। চালু হওয়ার পর চাইলে হোস্টিং আর সমস্যা ঠিক করার জন্য মাসিক কেয়ার প্ল্যান নিতে পারেন।",
  "Do you work with clients outside Bangladesh?": "বাংলাদেশের বাইরের কারো সাথে কাজ করেন?",
  "Yes. We work online, so we can work with you from anywhere. We speak English and Bangla.":
    "হ্যাঁ। আমরা অনলাইনে কাজ করি, তাই যেখানেই থাকুন একসাথে কাজ করা যায়। আমরা বাংলা আর ইংরেজি দুটোতেই কথা বলি।",
  "Can you improve the website I already have?": "আমার এখনকার ওয়েবসাইটটা কি ভালো করে দিতে পারবেন?",
  "Yes. We make websites work on phones, load faster and show up on Google. Send us the link and tell us what you’d like to fix.":
    "হ্যাঁ। আমরা ওয়েবসাইট ফোনে ঠিকমতো চালাই, দ্রুত খোলাই আর গুগলে খুঁজে পাওয়ার মতো করি। লিংকটা পাঠান, আর কী ঠিক করতে চান বলুন।",
  "Is Futels AI free?": "Futels AI কি ফ্রি?",
  "Yes, it’s free to try while it’s in early access. When paid plans start, they’ll be monthly subscriptions you can cancel any time. AI can make mistakes, so please check important answers.":
    "হ্যাঁ, শুরুর এই সময়টায় বিনামূল্যে ব্যবহার করা যাচ্ছে। টাকার প্ল্যান চালু হলে সেগুলো হবে মাসিক সাবস্ক্রিপশন, যেকোনো সময় বাতিল করা যাবে। তবে AI ভুল করতে পারে, তাই জরুরি উত্তর একবার মিলিয়ে নেবেন।",
  "How do I get help with my account?": "অ্যাকাউন্ট নিয়ে সমস্যা হলে কী করব?",
  "Use the contact page and choose “Help with my account”, or email support@futels.tech from the email you signed up with.":
    "যোগাযোগ পেজে গিয়ে “অ্যাকাউন্ট নিয়ে সাহায্য” বেছে নিন, অথবা যে ইমেইল দিয়ে অ্যাকাউন্ট খুলেছেন সেখান থেকে support@futels.tech-এ লিখুন।",

  // ---- founder
  "Fuyad Hassan": "ফুয়াদ হাসান",
  "Founder & CEO": "প্রতিষ্ঠাতা ও সিইও",
  "BSc in Software Engineering, Metropolitan University, Bangladesh": "বিএসসি ইন সফটওয়্যার ইঞ্জিনিয়ারিং, মেট্রোপলিটন ইউনিভার্সিটি, বাংলাদেশ",
  "Started Futels Technology to make simple, useful software for how people really work, beginning with schools, farmers and freelancers. A full-stack and machine-learning developer who designs, builds and launches every Futels product.":
    "মানুষের কাজে লাগে এমন সহজ সফটওয়্যার বানাতে ফুয়াদ Futels Technology শুরু করেছেন। শুরুটা স্কুল, কৃষক আর ফ্রিল্যান্সারদের দিয়ে। তিনি ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, Futels-এর প্রতিটি অ্যাপ নিজের হাতে ডিজাইন করেন, বানান আর চালু করেন।",
  "Fuyad Hassan started Futels Technology, a software company in Bangladesh, and runs it as CEO. A full-stack and machine-learning developer who designs, builds and launches every Futels product.":
    "ফুয়াদ হাসান বাংলাদেশের সফটওয়্যার কোম্পানি Futels Technology-র প্রতিষ্ঠাতা ও সিইও। তিনি ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার, Futels-এর প্রতিটি অ্যাপ নিজের হাতে ডিজাইন করেন, বানান আর চালু করেন।",
  "Role": "পদ",
  "Education": "পড়াশোনা",
  "Based in": "থাকেন",
  "Bangladesh": "বাংলাদেশ",
  "Why Futels": "কেন Futels",
  "What’s being built at Futels": "Futels-এ যা তৈরি হচ্ছে",
  "Chat, writing help, to-do lists and exam questions, in Bangla and English.": "বাংলা ও ইংরেজিতে চ্যাট, লেখায় সাহায্য, কাজের তালিকা আর পরীক্ষার প্রশ্ন।",
  "Attendance, fees and results for schools and coaching centres.": "স্কুল আর কোচিং সেন্টারের হাজিরা, বেতন আর ফলাফল।",
  "A farmer app that can check a rice leaf for disease from a photo.": "কৃষকদের অ্যাপ: ধানপাতার ছবি তুললেই রোগ চিনে নেয়।",
  "Websites and apps built for other businesses.": "অন্যদের ব্যবসার জন্য ওয়েবসাইট আর অ্যাপ বানিয়ে দেওয়া।",
  "See earlier projects, like a campus app and a live bus tracker, on the": "আগের কাজগুলো, যেমন ক্যাম্পাস অ্যাপ আর লাইভ বাস ট্র্যাকার, দেখতে পাবেন",
  "Work page": "আমাদের কাজ পেজে",
  "Work with Futels": "Futels-এর সাথে কাজ করুন",
  "Need a software tool made for your work? Tell us what you need, and we’ll tell you the cost and the time.":
    "আপনার কাজের জন্য নিজস্ব সফটওয়্যার লাগবে? কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।",
  "Or write to": "অথবা লিখুন",
  "Write to the founder directly:": "প্রতিষ্ঠাতাকে সরাসরি লিখুন:",

  // ---- work
  "What we’ve built": "আমরা যা বানিয়েছি",
  "Futels is new, so here is what its founder, Fuyad Hassan, built before Futels: campus apps that are in use, and machine-learning projects from university. Client projects will appear here once they’re live, with each client’s permission.":
    "Futels নতুন, তাই এখানে আছে এর প্রতিষ্ঠাতা ফুয়াদ হাসানের আগের কাজ: ক্যাম্পাসের কিছু অ্যাপ, যা এখন ব্যবহার হচ্ছে, আর বিশ্ববিদ্যালয়ের মেশিন লার্নিং প্রজেক্ট। ক্লায়েন্টের কাজ চালু হলে, তাঁদের অনুমতি নিয়ে এখানে দেখাব।",
  "More, including earlier coursework, on the": "আরও কাজ, পড়াশোনার প্রজেক্টসহ, আছে",
  "founder’s portfolio": "প্রতিষ্ঠাতার পোর্টফোলিওতে",
  "Need custom software?":
    "নিজস্ব সফটওয়্যার লাগবে?",
  "Futels Developer builds custom software tools for businesses: billing, stock, staff and reports, made to fit how you work. Tell us what you need, and we’ll tell you the cost and the time.":
    "Futels Developer ব্যবসার জন্য নিজস্ব সফটওয়্যার বানায়: বিল, স্টক, কর্মী আর রিপোর্টের হিসাব, আপনার কাজের ধরন মেনে। কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।",
  "Built with": "যা দিয়ে বানানো",
  "Live": "চালু আছে",
  "Code": "কোড",
  "Campus app for the founder's university": "প্রতিষ্ঠাতার বিশ্ববিদ্যালয়ের ক্যাম্পাস অ্যাপ",
  "A campus app for Android and the web: notices, events, class reminders, a live bus map, and MU AI, an assistant that finds past exam papers when you ask for them. The bus map is open to everyone; everything else needs a student email.":
    "অ্যান্ড্রয়েড আর ওয়েবের ক্যাম্পাস অ্যাপ: নোটিশ, অনুষ্ঠান, ক্লাসের রিমাইন্ডার, লাইভ বাস ম্যাপ, আর MU AI, যাকে বললেই আগের বছরের প্রশ্ন খুঁজে দেয়। বাস ম্যাপ সবাই দেখতে পারেন; বাকি সব কিছুর জন্য শিক্ষার্থীর ইমেইল লাগে।",
  "Class reminders as web push notifications, sent on time in Bangladesh time": "বাংলাদেশ সময় ধরে ঠিক সময়ে ক্লাসের রিমাইন্ডার",
  "Student-only access checked by the database itself, not just the app": "শুধু শিক্ষার্থীরাই ঢুকতে পারেন, আর সেটা যাচাই হয় ডেটাবেসেই",
  "An AI assistant that searches and reads uploaded exam papers": "আপলোড করা প্রশ্নপত্র খুঁজে পড়ে দেয় এমন AI সহকারী",
  "Open the web app": "ওয়েব অ্যাপ খুলুন",
  "Campus bus tracker": "ক্যাম্পাস বাস ট্র্যাকার",
  "Drivers share their location from a phone app, and students see each bus on a live map. One Flutter codebase builds the passenger, driver and admin apps, plus a web version of the passenger app.":
    "চালকেরা ফোনের অ্যাপ থেকে অবস্থান পাঠান, আর শিক্ষার্থীরা লাইভ ম্যাপে প্রতিটি বাস দেখেন। একই Flutter কোড দিয়ে যাত্রী, চালক আর অ্যাডমিনের অ্যাপ, সাথে যাত্রী অ্যাপের ওয়েব সংস্করণ বানানো।",
  "Three Android apps from one codebase": "একই কোড থেকে তিনটি অ্যান্ড্রয়েড অ্যাপ",
  "Live positions over Supabase Realtime": "Supabase Realtime দিয়ে বাসের সরাসরি অবস্থান",
  "Open the live map": "লাইভ ম্যাপ খুলুন",
  "Built with a classmate": "সহপাঠীর সাথে বানানো",
  "A Flask web app that uses spaCy to find people, organisations, dates and more in any text and highlight them, with a JSON API and a Docker setup.":
    "একটি Flask ওয়েব অ্যাপ, যা spaCy দিয়ে যেকোনো লেখা থেকে মানুষের নাম, প্রতিষ্ঠান, তারিখ এসব খুঁজে রঙ দিয়ে দেখায়; সাথে JSON API আর Docker সেটআপ।",
  "Code on GitHub": "GitHub-এ কোড দেখুন",
  "Machine-learning project": "মেশিন লার্নিং প্রজেক্ট",
  "A machine-learning model that classifies news articles as real or fake.": "একটি মেশিন লার্নিং মডেল, যা বলে দেয় খবরটা সত্যি না ভুয়া।",
  "Website": "ওয়েবসাইট",
  "A resource hub for student life: a static website, deployed on GitHub Pages.": "শিক্ষার্থীদের দরকারি তথ্যের একটি ওয়েবসাইট, চলছে GitHub Pages-এ।",
  "Visit the site": "সাইটটা দেখুন",
  "Machine learning": "মেশিন লার্নিং",

  // ---- Futels Web
  "Make your website better": "আপনার ওয়েবসাইট আরও ভালো করুন",
  "Already have a website? Send us the link and tell us what’s not working. We’ll tell you what we’d fix, what it costs and how long it takes.":
    "ওয়েবসাইট আছে? লিংকটা পাঠান, আর কী ঠিকমতো চলছে না বলুন। কী ঠিক করব, কত খরচ আর কত দিন লাগবে, আমরা জানিয়ে দেব।",
  "What we do": "আমরা যা করি",
  "Works on every screen": "সব স্ক্রিনে ঠিকঠাক",
  "Your site looks right and is easy to use on phones, tablets and computers.": "ফোন, ট্যাবলেট বা কম্পিউটার, সবখানে আপনার সাইট সুন্দর দেখাবে আর সহজে চলবে।",
  "Fix layouts that break or overflow on small screens": "ছোট স্ক্রিনে ভেঙে যাওয়া বা বেরিয়ে যাওয়া অংশ ঠিক করা",
  "Readable text and buttons big enough to tap": "পড়ার মতো লেখা, আর আঙুলে চাপার মতো বড় বোতাম",
  "Checked at real phone, tablet and desktop sizes": "ফোন, ট্যাবলেট আর কম্পিউটারে চালিয়ে দেখে নেওয়া",
  "Loads faster": "দ্রুত খোলে",
  "Pages open quickly, even on slow mobile internet.": "মোবাইলের ধীর ইন্টারনেটেও পেজ তাড়াতাড়ি খোলে।",
  "Smaller images, fonts and scripts": "ছবি, ফন্ট আর কোড হালকা করা",
  "Each page loads only what it needs": "প্রতিটি পেজে শুধু দরকারি জিনিসটুকুই লোড হয়",
  "Speed measured before and after": "কাজের আগে আর পরে গতি মেপে দেখানো",
  "Shows up on Google": "গুগলে খুঁজে পাওয়া যায়",
  "Help people find your site when they search on Google.": "মানুষ গুগলে খুঁজলে যেন আপনার সাইটটা পায়।",
  "Page titles, descriptions and headings that match what people search": "মানুষ যা লিখে খোঁজে, সেই অনুযায়ী পেজের শিরোনাম আর বিবরণ",
  "Google Search Console and a sitemap set up": "Google Search Console আর সাইটম্যাপ সেট করে দেওয়া",
  "Google Business Profile for local businesses": "এলাকার ব্যবসার জন্য Google Business Profile",
  "Know your visitors": "কারা আসছে জানুন",
  "See how many people visit, where they come from and what they do.": "কতজন আসছে, কোথা থেকে আসছে আর কী করছে, সব দেখুন।",
  "Google Analytics 4, or a privacy-friendly alternative": "Google Analytics 4, অথবা গোপনীয়তা রক্ষা করে এমন অন্য কিছু",
  "Track the actions that matter: enquiries, calls, orders": "যে কাজগুলো জরুরি সেগুলোর হিসাব: জিজ্ঞাসা, ফোন, অর্ডার",
  "A simple dashboard you can read without help": "নিজেই বুঝতে পারবেন এমন সহজ ড্যাশবোর্ড",
  "Need custom software made for your business? That’s": "ব্যবসার জন্য নিজস্ব সফটওয়্যার বানাতে চান? সেটা করে",
  ": tell us what you need and we’ll quote the cost and the time.": "। কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।",
  "How it works": "কাজটা যেভাবে হয়",
  "Send us your website": "ওয়েবসাইটটা পাঠান",
  "The link, and what you'd like to be better: more enquiries, faster pages, showing up on Google.": "লিংকটা পাঠান, আর কী ভালো চান বলুন: আরও বেশি জিজ্ঞাসা, দ্রুত পেজ, নাকি গুগলে আসা।",
  "We look and reply": "আমরা দেখে জানাই",
  "What we'd change and why, the cost and how long it takes. You decide whether to go ahead.": "কী বদলাব আর কেন, কত খরচ আর কত সময়। এগোবেন কিনা, সেটা আপনার সিদ্ধান্ত।",
  "We do the work": "আমরা কাজটা করি",
  "Changes are made and checked on phones and computers before anything goes live.": "সব বদল ফোন আর কম্পিউটারে দেখে নিয়ে তবেই চালু করি।",
  "We show the difference": "পার্থক্যটা দেখাই",
  "Speed, search and visitor numbers from before and after, so you can see what changed.": "আগে আর পরের গতি, সার্চ আর ভিজিটরের সংখ্যা পাশাপাশি, যাতে নিজেই দেখেন কী বদলাল।",
  "One thing we won’t promise: first place on Google. Nobody can honestly promise that. We fix what holds your site back and show you the numbers before and after.":
    "একটা কথা আমরা দেব না: গুগলে এক নম্বরে আনা। সৎভাবে কেউ এটা কথা দিতে পারে না। আপনার সাইট যে কারণে পিছিয়ে আছে, আমরা তা ঠিক করি, আর আগে-পরের হিসাব দেখাই।",
  "Want us to look at your website?": "আপনার ওয়েবসাইটটা একবার দেখাতে চান?",
  "Send us the link and tell us what you’d like to improve. To see what we’ve built, look at": "লিংকটা পাঠান, আর কী ভালো করতে চান বলুন। আমরা কী বানিয়েছি দেখতে চাইলে দেখুন",
  "past work": "আগের কাজ",

  // ---- Futels Web services (2026-11-08)
  "Websites, apps and online marketing":
    "ওয়েবসাইট, অ্যাপ আর অনলাইন মার্কেটিং",
  "Everything your business needs online. We design and build websites and apps, bring you customers with SEO and ads, set up online payments and keep it all secure. Tell us what you need, and we’ll tell you the cost and the time.":
    "অনলাইনে আপনার ব্যবসার যা যা লাগে, সব এক জায়গায়। ওয়েবসাইট আর অ্যাপ ডিজাইন করে বানাই, SEO আর বিজ্ঞাপন দিয়ে গ্রাহক আনি, অনলাইনে টাকা নেওয়ার ব্যবস্থা করি, আর সবকিছু নিরাপদ রাখি। কী লাগবে বলুন, খরচ আর সময় আমরা জানিয়ে দেব।",
  "Our services":
    "আমাদের সেবা",
  "Websites and apps":
    "ওয়েবসাইট আর অ্যাপ",
  "New websites, web apps and Android apps, built from the ground up.":
    "নতুন ওয়েবসাইট, ওয়েব অ্যাপ আর অ্যান্ড্রয়েড অ্যাপ, একদম শুরু থেকে বানানো।",
  "Website development":
    "ওয়েবসাইট তৈরি",
  "A fast, modern website for your business, built from scratch.":
    "আপনার ব্যবসার জন্য দ্রুত, আধুনিক ওয়েবসাইট, একদম শুরু থেকে বানানো।",
  "Business, shop, school and portfolio sites":
    "ব্যবসা, দোকান, স্কুল আর পোর্টফোলিও সাইট",
  "Easy for you to update later":
    "পরে নিজেই সহজে বদলাতে পারবেন",
  "Domain, hosting and email set up":
    "ডোমেইন, হোস্টিং আর ইমেইল সেট করে দেওয়া",
  "Looks right on phones and computers":
    "ফোন আর কম্পিউটার দুটোতেই ঠিক দেখায়",
  "Web app development":
    "ওয়েব অ্যাপ তৈরি",
  "Software that runs in the browser: dashboards, booking systems, portals and more.":
    "ব্রাউজারে চলে এমন সফটওয়্যার: ড্যাশবোর্ড, বুকিং সিস্টেম, পোর্টাল আর আরও অনেক কিছু।",
  "Logins, roles and admin panels":
    "লগইন, কে কী করতে পারবে তা ঠিক করা, আর অ্যাডমিন প্যানেল",
  "Works on phones and computers, nothing to install":
    "ফোন আর কম্পিউটার দুটোতেই চলে, কিছু ইনস্টল করতে হয় না",
  "Built to keep up as you get more users":
    "ব্যবহারকারী বাড়লেও যেন ঠিকঠাক চলে, সেভাবে বানানো",
  "Android app development":
    "অ্যান্ড্রয়েড অ্যাপ তৈরি",
  "An Android app for your customers or your team, ready for Google Play.":
    "আপনার গ্রাহক বা কর্মীদের জন্য অ্যান্ড্রয়েড অ্যাপ, Google Play-তে দেওয়ার মতো করে তৈরি।",
  "Built with Flutter, so an iPhone version can follow":
    "Flutter দিয়ে বানানো, তাই পরে আইফোন ভার্সনও করা যায়",
  "Keeps working on a weak internet connection where it matters":
    "দরকারি জায়গায় দুর্বল ইন্টারনেটেও চলে",
  "Published on Google Play for you":
    "Google Play-তে তুলে দেওয়ার কাজটাও আমরা করি",
  "Frontend development":
    "সাইটের সামনের অংশ",
  "The part people see and use: fast, clean pages that work in every browser.":
    "সাইটের যে অংশ মানুষ দেখে আর ব্যবহার করে: দ্রুত, পরিষ্কার পেজ, সব ব্রাউজারে চলে।",
  "React and Next.js":
    "React আর Next.js দিয়ে বানানো",
  "Works with a keyboard and with screen readers":
    "কিবোর্ড আর স্ক্রিন রিডার দিয়েও ব্যবহার করা যায়",
  "Your design turned into a working site":
    "আপনার ডিজাইন থেকে চালু সাইট বানানো",
  "Backend development":
    "সাইটের ভেতরের কাজ",
  "The engine behind your site: data, logins, payments and links to other services.":
    "সাইটের ভেতরের ইঞ্জিন: তথ্য রাখা, লগইন, পেমেন্ট আর অন্য সার্ভিসের সাথে যোগাযোগ।",
  "APIs and databases (MongoDB, PostgreSQL)":
    "তথ্য রাখার ব্যবস্থা: MongoDB, PostgreSQL",
  "Secure sign-in and user accounts":
    "নিরাপদ লগইন আর সবার আলাদা অ্যাকাউন্ট",
  "Connections to SMS, email and payment services":
    "SMS, ইমেইল আর পেমেন্ট সার্ভিসের সাথে সংযোগ",
  "Design":
    "ডিজাইন",
  "How your site looks, and how easy it is to use.":
    "আপনার সাইট দেখতে কেমন, আর ব্যবহার করা কতটা সহজ।",
  "Web design":
    "ওয়েব ডিজাইন",
  "A clean, modern look that fits your brand and helps people trust you.":
    "পরিষ্কার, আধুনিক চেহারা, যা আপনার ব্র্যান্ডের সাথে মানায় আর মানুষের আস্থা বাড়ায়।",
  "Layouts, colours and fonts chosen for your business":
    "আপনার ব্যবসা অনুযায়ী লেআউট, রং আর ফন্ট",
  "Bangla and English text that’s easy to read":
    "বাংলা আর ইংরেজি লেখা, পড়তে সহজ",
  "Designs you see and approve before we build":
    "বানানোর আগেই ডিজাইন দেখে অনুমোদন দেবেন",
  "UI/UX design":
    "UI/UX ডিজাইন",
  "Screens that are simple to use, so people find what they need and finish what they started.":
    "ব্যবহারে সহজ স্ক্রিন, যাতে মানুষ দরকারি জিনিস খুঁজে পায় আর শুরু করা কাজ শেষ করে।",
  "Clear steps for signing up, ordering and booking":
    "সাইন-আপ, অর্ডার আর বুকিংয়ের সহজ, পরিষ্কার ধাপ",
  "Clickable prototypes to try before building":
    "বানানোর আগে ক্লিক করে চালিয়ে দেখার মতো নমুনা",
  "Fixes for the places where people get stuck":
    "যেখানে মানুষ আটকে যায়, সেগুলো ঠিক করা",
  "Marketing":
    "মার্কেটিং",
  "Bring more people to your site, and see what’s working.":
    "আপনার সাইটে আরও মানুষ আনা, আর কোনটা কাজ করছে তা দেখা।",
  "SEO: show up on Google":
    "SEO: গুগলে খুঁজে পাওয়া",
  "Meta ads: Facebook and Instagram":
    "Meta বিজ্ঞাপন: Facebook আর Instagram",
  "Ads that reach the right people on Facebook and Instagram.":
    "Facebook আর Instagram-এ ঠিক মানুষের কাছে পৌঁছায় এমন বিজ্ঞাপন।",
  "Campaign set-up and choosing who sees your ads":
    "ক্যাম্পেইন সেটআপ, আর কারা বিজ্ঞাপন দেখবে তা ঠিক করা",
  "Ad posts and short video ideas":
    "বিজ্ঞাপনের পোস্ট আর ছোট ভিডিওর আইডিয়া",
  "A monthly report: what you spent and what came of it":
    "প্রতি মাসে রিপোর্ট: কত খরচ হলো, আর কী ফল এলো",
  "Your ad budget goes to Meta directly; our fee is for the work":
    "বিজ্ঞাপনের বাজেট সরাসরি Meta-কে দেবেন, আমাদের ফি শুধু কাজের জন্য",
  "Google Ads":
    "Google Ads",
  "Show up at the top of Google when people search for what you sell.":
    "কেউ আপনার পণ্য বা সেবা খুঁজলে গুগলের একদম ওপরে দেখান।",
  "Search and YouTube campaigns":
    "Search আর YouTube ক্যাম্পেইন",
  "Keywords and ads written with your customers in mind":
    "আপনার গ্রাহকের কথা ভেবে কিওয়ার্ড আর বিজ্ঞাপন লেখা",
  "Calls, enquiries and sales from ads tracked":
    "বিজ্ঞাপন থেকে কত ফোন, জিজ্ঞাসা আর বিক্রি এলো, তার হিসাব",
  "Your ad budget goes to Google directly; our fee is for the work":
    "বিজ্ঞাপনের বাজেট সরাসরি Google-কে দেবেন, আমাদের ফি শুধু কাজের জন্য",
  "Speed, payments and security":
    "গতি, পেমেন্ট আর নিরাপত্তা",
  "Keep your site fast, take payments online and keep it safe.":
    "সাইট দ্রুত রাখা, অনলাইনে টাকা নেওয়া আর নিরাপদ রাখা।",
  "Speed and efficiency":
    "গতি আর দক্ষতা",
  "Leaner code that costs less to host":
    "হালকা কোড, তাই হোস্টিং খরচও কম",
  "Online payments with SSLCOMMERZ":
    "SSLCOMMERZ দিয়ে অনলাইন পেমেন্ট",
  "Take payments on your site by bKash, Nagad, cards and bank, through SSLCOMMERZ.":
    "SSLCOMMERZ-এর মাধ্যমে আপনার সাইটে বিকাশ, নগদ, কার্ড আর ব্যাংকে টাকা নিন।",
  "Checkout added to your site or app":
    "আপনার সাইট বা অ্যাপে পেমেন্টের ব্যবস্থা যোগ করা",
  "Payments recorded safely, receipts sent automatically":
    "পেমেন্টের হিসাব নিরাপদে রাখা, রসিদ নিজে থেকেই চলে যায়",
  "Tested in SSLCOMMERZ’s test mode before going live":
    "চালুর আগে SSLCOMMERZ-এর টেস্ট মোডে পুরোটা যাচাই",
  "You need your own SSLCOMMERZ merchant account; we help you apply":
    "আপনার নিজের SSLCOMMERZ মার্চেন্ট অ্যাকাউন্ট লাগবে, আবেদনে আমরা সাহায্য করি",
  "Cyber security":
    "সাইবার নিরাপত্তা",
  "Find and fix the weak spots in your website before someone else does.":
    "অন্য কেউ খুঁজে পাওয়ার আগেই ওয়েবসাইটের দুর্বল জায়গাগুলো খুঁজে ঠিক করা।",
  "A check of your site, logins and server settings":
    "সাইট, লগইন আর সার্ভারের সেটিংস পরীক্ষা",
  "HTTPS, security headers and strong sign-in set up":
    "HTTPS, সিকিউরিটি হেডার আর শক্ত লগইন সেট করে দেওয়া",
  "Regular backups and updates, so you can recover fast":
    "নিয়মিত ব্যাকআপ আর আপডেট, যাতে সমস্যা হলে দ্রুত সামলানো যায়",
  "A plain-language report of what we found and fixed":
    "কী পাওয়া গেলো আর কী ঠিক হলো, সহজ ভাষায় রিপোর্ট",
  "Need bigger custom software, like a business system or your own AI? That’s":
    "বড় কাস্টম সফটওয়্যার, যেমন ব্যবসার পুরো সিস্টেম বা নিজস্ব AI লাগবে? সেটা করে",
  "Tell us what you need":
    "কী লাগবে বলুন",
  "A website, an app, ads, or fixes to the site you have. Send a link if you have one.":
    "ওয়েবসাইট, অ্যাপ, বিজ্ঞাপন, নাকি এখনকার সাইট ঠিক করা। সাইট থাকলে লিংকটাও পাঠান।",
  "Tell us about your project":
    "আপনার কাজের কথা বলুন",
  "Send us a message about what you need. To see what we’ve built, look at":
    "কী লাগবে লিখে পাঠান। আমরা আগে কী বানিয়েছি দেখতে চাইলে দেখুন",
  "Get a quote":
    "খরচ জেনে নিন",
  "Websites, apps, ads and online payments.":
    "ওয়েবসাইট, অ্যাপ, বিজ্ঞাপন আর অনলাইন পেমেন্ট।",
  "We design and build websites, web apps and Android apps, bring you customers with SEO and Meta and Google ads, set up SSLCOMMERZ payments and keep it all secure.":
    "ওয়েবসাইট, ওয়েব অ্যাপ আর অ্যান্ড্রয়েড অ্যাপ ডিজাইন করে বানাই, SEO আর Meta ও Google বিজ্ঞাপন দিয়ে গ্রাহক আনি, SSLCOMMERZ পেমেন্ট চালু করি, আর সবকিছু নিরাপদ রাখি।",

  "Tap the services you need, then get a quote.": "যে সেবাগুলো লাগবে চাপুন, তারপর খরচ জেনে নিন।",
  "Add": "যোগ করুন",
  "Added": "যোগ হয়েছে",
  "{n} selected": "{n}টি বেছে নিয়েছেন",
  "Clear": "মুছুন",
  "I’m interested in:": "আমার যা দরকার:",

  // ---- speed check (Futels Web)
  "How fast is your website?": "আপনার ওয়েবসাইট কতটা দ্রুত?",
  "Type your website’s address. Google opens it the way a real phone would and times it. Free, and it takes about a minute.": "ওয়েবসাইটের ঠিকানা লিখুন। গুগল একটা সত্যিকারের ফোনের মতো করে সাইটটা খুলে সময় মাপবে। বিনামূল্যে, মিনিটখানেক লাগে।",
  "Test as": "যেভাবে পরীক্ষা হবে",
  "Phone": "ফোন",
  "Computer": "কম্পিউটার",
  "Check speed": "গতি দেখুন",
  "This takes up to a minute: Google is opening your site right now.": "এক মিনিট পর্যন্ত লাগতে পারে: গুগল এখন আপনার সাইটটা খুলছে।",
  "Result for": "ফলাফল",
  "Speed score": "গতির স্কোর",
  "on a phone": "ফোনে",
  "on a computer": "কম্পিউটারে",
  "Checked": "পরীক্ষা হয়েছে",
  "Fast. Visitors won’t be kept waiting.": "দ্রুত। ভিজিটরদের অপেক্ষা করতে হবে না।",
  "Not bad, but it could be faster.": "খারাপ না, তবে আরও দ্রুত হতে পারে।",
  "Slow. Many visitors leave before a slow page opens.": "ধীর। ধীর পেজ খোলার আগেই অনেকে চলে যায়।",
  "Slow": "ধীর",
  "First thing appears": "প্রথম কিছু দেখা যায়",
  "When the first text or picture shows up.": "প্রথম লেখা বা ছবি কখন দেখা যায়।",
  "Main content appears": "মূল অংশ দেখা যায়",
  "When the biggest part of the page, usually the main picture or heading, is visible.": "পেজের সবচেয়ে বড় অংশ, সাধারণত মূল ছবি বা শিরোনাম, কখন দেখা যায়।",
  "Page fills in": "পুরো পেজ ভরে ওঠে",
  "How quickly the whole page fills in.": "পুরো পেজটা কত তাড়াতাড়ি ভরে ওঠে।",
  "Ready to use": "চাপ দিলে সাড়া দেয়",
  "How long the page is too busy to respond when someone taps.": "পেজ কতক্ষণ এত ব্যস্ত থাকে যে চাপ দিলেও সাড়া দেয় না।",
  "Stays still": "জিনিস নড়াচড়া করে না",
  "How much text and pictures jump around while it loads. Lower is better.": "লোড হওয়ার সময় লেখা আর ছবি কতটা সরে যায়। যত কম, তত ভালো।",
  "What would make it faster": "যা করলে আরও দ্রুত হবে",
  "Load styles and scripts without holding up the page": "পেজ আটকে না রেখে স্টাইল আর স্ক্রিপ্ট লোড করা",
  "Compress the images": "ছবিগুলো কমপ্রেস করে ছোট করা",
  "Use modern image formats (WebP, AVIF)": "আধুনিক ছবির ফরম্যাট (WebP, AVIF) ব্যবহার করা",
  "Send phones smaller images": "ফোনে ছোট আকারের ছবি পাঠানো",
  "Load pictures further down only when they’re needed": "নিচের দিকের ছবি দরকার হলেই লোড করা",
  "Remove code the page doesn’t use": "পেজে কাজে লাগে না এমন কোড বাদ দেওয়া",
  "Remove styles the page doesn’t use": "কাজে লাগে না এমন স্টাইল বাদ দেওয়া",
  "Shrink the JavaScript files": "JavaScript ফাইল ছোট করা",
  "Shrink the CSS files": "CSS ফাইল ছোট করা",
  "Make the server answer faster": "সার্ভার যেন দ্রুত সাড়া দেয়",
  "Turn on compression on the server": "সার্ভারে কমপ্রেশন চালু করা",
  "Avoid extra redirects": "বাড়তি রিডাইরেক্ট বাদ দেওয়া",
  "Use video instead of big GIFs": "বড় GIF-এর বদলে ভিডিও ব্যবহার করা",
  "Let browsers keep files for longer (caching)": "ব্রাউজারকে ফাইল বেশিদিন রেখে দিতে দেওয়া (ক্যাশিং)",
  "Make the whole page lighter": "পুরো পেজটা হালকা করা",
  "Simplify the page’s structure": "পেজের গঠন সহজ করা",
  "Show text while the fonts are still loading": "ফন্ট লোড হওয়ার সময়ও লেখা দেখানো",
  "Cut down outside scripts (chat widgets, trackers)": "বাইরের স্ক্রিপ্ট (চ্যাট উইজেট, ট্র্যাকার) কমানো",
  "could save about {s}": "প্রায় {s} বাঁচতে পারে",
  "Nothing big to fix. Nice work.": "বড় কিছু ঠিক করার নেই। চমৎকার।",
  "Real visitors (Chrome, last 28 days): the main content appears in {s}": "সত্যিকারের ভিজিটরদের কাছে (Chrome, গত ২৮ দিন) মূল অংশ দেখা যায় {s}-এ",
  "Measured by Google PageSpeed Insights.": "মেপেছে Google PageSpeed Insights।",
  "s": "সেকেন্ড",
  "ms": "মিলিসেকেন্ড",
  "Want it faster?": "আরও দ্রুত চান?",
  "We fix what slows your site down and show you the speed before and after.": "যা আপনার সাইটকে ধীর করছে আমরা তা ঠিক করি, আর আগে-পরের গতি দেখাই।",
  "Make my site faster": "আমার সাইট দ্রুত করুন",
  "Google couldn’t open that page. Check the address and try again.": "গুগল পেজটা খুলতে পারেনি। ঠিকানাটা দেখে আবার চেষ্টা করুন।",
  "The test took too long. Some sites are very slow to load; try again in a minute.": "পরীক্ষায় অনেক সময় লেগে গেছে। কিছু সাইট খুব ধীরে খোলে; এক মিনিট পর আবার চেষ্টা করুন।",
  "Google’s speed test is busy right now. Please try again in a few minutes.": "গুগলের গতি পরীক্ষা এখন ব্যস্ত। কয়েক মিনিট পর আবার চেষ্টা করুন।",

  // ---- contact
  "Need custom software for your business, want your website fixed, or have a question about a Futels product? Write to us below. A real person will reply.":
    "ব্যবসার জন্য নিজস্ব সফটওয়্যার লাগবে, ওয়েবসাইট ঠিক করাতে চান, নাকি Futels-এর কোনো অ্যাপ নিয়ে প্রশ্ন আছে? নিচে লিখুন। একজন মানুষই আপনাকে উত্তর দেবেন।",
  "Thanks, your message is on its way.": "ধন্যবাদ, আপনার বার্তা আমাদের কাছে পৌঁছে গেছে।",
  "We read every message ourselves and will reply by email. You can also write to us at": "প্রতিটি বার্তা আমরা নিজেরাই পড়ি, আর ইমেইলে উত্তর দিই। চাইলে সরাসরিও লিখতে পারেন",
  "Your name": "আপনার নাম",
  "Email": "ইমেইল",
  "What is it about?": "কী নিয়ে লিখছেন?",
  "Choose one": "একটা বেছে নিন",
  "Business or school": "ব্যবসা বা স্কুলের নাম",
  "(optional)": "(না দিলেও চলবে)",
  "Message": "আপনার কথা",
  "What do you need, and by when? Links to your current website or examples you like help too.": "কী লাগবে, আর কবের মধ্যে? এখনকার ওয়েবসাইটের লিংক বা পছন্দের কোনো নমুনা দিলে আরও ভালো হয়।",
  "Sending…": "পাঠানো হচ্ছে…",
  "Send message": "পাঠিয়ে দিন",
  "We use your details only to reply. See our": "আপনার তথ্য শুধু উত্তর দিতেই ব্যবহার করি। দেখুন আমাদের",
  "privacy policy": "গোপনীয়তা নীতি",
  "For projects, support and anything else.": "কাজ, সাহায্য বা অন্য যেকোনো বিষয়ে।",
  "Security": "নিরাপত্তা",
  "Found a security problem? See": "নিরাপত্তার কোনো সমস্যা পেয়েছেন? দেখুন",
  "how to report it": "কীভাবে জানাবেন",
  "Where we are": "আমরা কোথায়",
  "Futels Technology is based in Bangladesh and works with clients online.": "Futels Technology বাংলাদেশে, আর আমরা ক্লায়েন্টদের সাথে অনলাইনে কাজ করি।",
  "Follow Futels": "Futels-কে ফলো করুন",
  "What happens next": "এরপর কী হবে",
  "We read it": "আমরা পড়ি",
  "A person at Futels reads every message. No bots, no ticket queue.": "Futels-এর একজন মানুষই প্রতিটি বার্তা পড়েন। কোনো রোবট নেই, লাইনে অপেক্ষাও নেই।",
  "We ask what we need": "দরকার হলে জিজ্ঞেস করি",
  "For a project, we may ask a few questions about what it should do and when you need it.": "কাজ হলে, কী কী করতে হবে আর কবে লাগবে, সে নিয়ে কয়েকটা প্রশ্ন করতে পারি।",
  "You get a clear answer": "পরিষ্কার উত্তর পান",
  "For projects, a written quote with the cost and the time it takes, before any work starts.": "কাজের ক্ষেত্রে, শুরুর আগেই খরচ আর সময় লিখে জানিয়ে দিই।",
  "Custom software for my business":
    "আমার ব্যবসার জন্য নিজস্ব সফটওয়্যার",
  "Improve my current website": "এখনকার ওয়েবসাইট ভালো করা",
  "A Futels product": "Futels-এর কোনো অ্যাপ",
  "A security check": "নিরাপত্তা পরীক্ষা",
  "Futels API or plugins (paid plan)": "Futels API বা প্লাগইন (পেইড প্ল্যান)",
  "Help with my account": "অ্যাকাউন্ট নিয়ে সাহায্য",
  "Something else": "অন্য কিছু",

  // ---- form messages (from the server actions)
  "Too many tries. Please wait a minute and try again.": "অনেকবার চেষ্টা হয়ে গেছে। এক মিনিট পরে আবার চেষ্টা করুন।",
  "Please complete the verification and try again.": "যাচাইটা সম্পন্ন করে আবার চেষ্টা করুন।",
  "That email doesn't look right. Mind checking it?": "ইমেইলটা ঠিক মনে হচ্ছে না। একবার দেখে নেবেন?",
  "Something went wrong on our side. Please try again, or email support@futels.tech.": "আমাদের দিকে একটা সমস্যা হয়েছে। আবার চেষ্টা করুন, অথবা support@futels.tech-এ ইমেইল করুন।",
  "Too many messages. Please wait a minute and try again.": "অনেক বার্তা পাঠানো হয়ে গেছে। এক মিনিট পরে আবার চেষ্টা করুন।",
  "Please tell us your name.": "আপনার নামটা লিখুন।",
  "That name is too long.": "নামটা অনেক লম্বা হয়ে গেছে।",
  "Please pick what your message is about.": "কী নিয়ে লিখছেন, সেটা বেছে নিন।",
  "That business name is too long.": "ব্যবসার নামটা অনেক লম্বা হয়ে গেছে।",
  "Please write a little more so we can help.": "আরেকটু খুলে লিখুন, যাতে ঠিকমতো সাহায্য করতে পারি।",
  "Please keep your message under 5,000 characters.": "বার্তাটা ৫,০০০ অক্ষরের মধ্যে রাখুন।",
  "Please check the form and try again.": "ফর্মটা একবার দেখে আবার চেষ্টা করুন।",

  // ---- news
  "What’s new at Futels.": "Futels-এ নতুন কী।",
  "Launches, updates and plans from Futels Technology, newest first.": "Futels Technology-এর নতুন অ্যাপ, খবর আর পরিকল্পনা। নতুনগুলো সবার আগে।",
  "All news": "সব খবর",
  "By": "লিখেছেন",
  "Futels AI": "Futels AI",
  "Futels Education": "Futels Education",
  "Futels Agriculture": "Futels Agriculture",
  "Futels Finance": "Futels Finance",
  "Accounts": "অ্যাকাউন্ট",
  "Futels Finance will use licensed payment gateways": "Futels Finance চলবে লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ে দিয়ে",
  "Futels Finance is planned as invoice and payment software for businesses, built on licensed Bangladeshi payment gateways such as SSLCommerz.":
    "Futels Finance হবে ব্যবসার বিল আর টাকা নেওয়ার সফটওয়্যার, যা চলবে SSLCommerz-এর মতো বাংলাদেশের লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ে দিয়ে।",
  "Futels Finance is the part of Futels that will help businesses send invoices and take payments online. It is still planned, not built.":
    "Futels Finance দিয়ে ব্যবসাগুলো অনলাইনে বিল পাঠাতে আর টাকা নিতে পারবে। এটা এখনো পরিকল্পনায় আছে, বানানো শুরু হয়নি।",
  "We decided how it will work: payments will go through licensed payment gateways in Bangladesh, such as SSLCommerz, which handle cards and mobile wallets. Futels will never hold customers' money itself.":
    "কীভাবে চলবে তা আমরা ঠিক করেছি: টাকা আসবে SSLCommerz-এর মতো বাংলাদেশের লাইসেন্সপ্রাপ্ত পেমেন্ট গেটওয়ে দিয়ে, যারা কার্ড আর মোবাইল ওয়ালেট সামলায়। গ্রাহকের টাকা Futels কখনো নিজের কাছে রাখবে না।",
  "Our Trust, Privacy and Terms pages now describe this plan. We will announce Futels Finance here when it opens.":
    "আমাদের নিরাপত্তা, গোপনীয়তা আর ব্যবহারের শর্তের পেজে এখন এই পরিকল্পনা লেখা আছে। Futels Finance চালু হলে এখানেই জানাব।",
  "Read how we protect payments": "পেমেন্ট কীভাবে সুরক্ষিত রাখি পড়ুন",
  "A new rice leaf checker, trained on photos from real fields": "ধানপাতা চেনার নতুন সংস্করণ, মাঠে তোলা ছবি দিয়ে শেখানো",
  "The photo check in the ফসলবন্ধু farmer app has a new version, trained with photos taken in rice fields instead of only lab photos. It is still a test version.":
    "ফসলবন্ধু অ্যাপে ছবি দেখে রোগ চেনার নতুন সংস্করণ এসেছে। এবার শুধু ল্যাবের ছবি নয়, ধানক্ষেতে তোলা ছবি দিয়েও শেখানো হয়েছে। এটা এখনো পরীক্ষামূলক।",
  "ফসলবন্ধু, the Bangla farmer app from Futels Agriculture, can look at a photo of a rice leaf and suggest which common disease it might have.":
    "Futels Agriculture-এর বাংলা অ্যাপ ফসলবন্ধু ধানপাতার ছবি দেখে বলতে পারে পাতায় কোন সাধারণ রোগ হতে পারে।",
  "The first version learned mostly from clean photos taken in a lab, and it did poorly on photos taken by farmers in the field. The new version was trained with real field photos, and it does much better on them in our own tests.":
    "প্রথম সংস্করণ বেশিরভাগ শিখেছিল ল্যাবে তোলা পরিষ্কার ছবি থেকে, তাই মাঠে কৃষকের তোলা ছবিতে ভালো কাজ করতো না। নতুনটা শিখেছে মাঠে তোলা ছবি থেকে, আর আমাদের নিজেদের পরীক্ষায় সেসব ছবিতে অনেক ভালো করছে।",
  "It is still a test version and it can be wrong. The app says so, and farmers should confirm a disease with a local agriculture officer before spending money on treatment.":
    "এটা এখনো পরীক্ষামূলক, ভুলও হতে পারে। অ্যাপেও সেটা বলা আছে। ওষুধে টাকা খরচের আগে স্থানীয় কৃষি কর্মকর্তার কাছ থেকে রোগটা নিশ্চিত হয়ে নিন।",
  "Open ফসলবন্ধু": "ফসলবন্ধু খুলুন",
  "One Futels account for every app": "সব অ্যাপের জন্য একটাই Futels অ্যাকাউন্ট",
  "Futels accounts now run on one sign-in system, built so the same account works across every Futels app, with two-step login.":
    "এখন একটাই Futels অ্যাকাউন্ট দিয়ে Futels-এর সব অ্যাপে ঢোকা যায়, দুই ধাপের লগইনসহ।",
  "Futels accounts now run on one sign-in system, so one account can be used across futels.com and the Futels apps instead of a separate login for each.":
    "আলাদা আলাদা লগইনের ঝামেলা নেই। একটা অ্যাকাউন্ট দিয়েই futels.com আর Futels-এর সব অ্যাপ ব্যবহার করা যায়।",
  "You can sign in with an email address, and turn on two-step login with an authenticator app in Account and security.":
    "ইমেইল দিয়ে সাইন ইন করা যায়, আর Account and security-তে অথেনটিকেটর অ্যাপ দিয়ে দুই ধাপের লগইন চালু করা যায়।",
  "Sign-in is handled by Clerk, a company that specialises in secure logins, so Futels never sees your password.":
    "সাইন-ইন সামলায় Clerk, নিরাপদ লগইনের বিশেষজ্ঞ একটি প্রতিষ্ঠান। তাই আপনার পাসওয়ার্ড Futels কখনো দেখে না।",
  "Create an account": "অ্যাকাউন্ট খুলুন",
  "ফসলবন্ধু, a Bangla app for rice farmers, is online": "ধানচাষিদের বাংলা অ্যাপ ফসলবন্ধু এখন অনলাইনে",
  "The first Futels Agriculture app is online: local weather, a guide to common rice diseases and a crop price notebook, all in Bangla.":
    "Futels Agriculture-এর প্রথম অ্যাপ অনলাইনে: এলাকার আবহাওয়া, ধানের সাধারণ রোগের গাইড আর ফসলের দামের খাতা, সবই বাংলায়।",
  "ফসলবন্ধু (Fosolbondhu) is a free Bangla app for rice farmers from Futels Agriculture. It opens in the browser on any phone, with nothing to install.":
    "ফসলবন্ধু ধানচাষিদের জন্য Futels Agriculture-এর বিনামূল্যের বাংলা অ্যাপ। যেকোনো ফোনের ব্রাউজারেই খোলে, কিছু ইনস্টল করতে হয় না।",
  "It shows the weather for the farmer's own union or ward, explains the common rice diseases with pictures and what to do about each, and keeps a simple notebook of crop prices.":
    "কৃষকের নিজের ইউনিয়ন বা ওয়ার্ডের আবহাওয়া দেখায়, ছবিসহ ধানের সাধারণ রোগ আর কোনটায় কী করতে হবে তা বলে দেয়, আর ফসলের দাম লিখে রাখার একটা সহজ খাতা রাখে।",
  "It is an early version. We are working with farmers to learn what helps most in the field.": "এটা প্রথম সংস্করণ। মাঠে কোনটা সবচেয়ে কাজে লাগে, তা জানতে আমরা কৃষকদের সাথেই কাজ করছি।",
  "Futels AI opens in early access": "Futels AI এখন সবার জন্য খোলা",
  "Futels AI is online with four tools in Bangla and English: a chat assistant, a business writer, a client-feedback to-do maker and an exam question maker.":
    "Futels AI-তে বাংলা আর ইংরেজিতে চারটি টুল: চ্যাট সহকারী, ব্যবসার লেখা, ক্লায়েন্টের কথা থেকে কাজের তালিকা, আর পরীক্ষার প্রশ্ন বানানো।",
  "Futels AI is a set of small AI tools for everyday work in Bangla and English, free to try in early access.":
    "Futels AI হলো বাংলা আর ইংরেজিতে রোজকার কাজের কয়েকটি ছোট AI টুল। শুরুর এই সময়ে বিনামূল্যে ব্যবহার করা যাচ্ছে।",
  "Chat answers questions and helps you plan and write. Business writer drafts Facebook posts, product descriptions and customer replies from the facts you give. Feedback to To-do turns a long client message thread into a clear list of who does what. Exam question maker writes multiple-choice questions with answers, from Class 1 to admission tests.":
    "চ্যাট প্রশ্নের উত্তর দেয়, পরিকল্পনা আর লেখায় সাহায্য করে। ব্যবসার লেখা টুল আপনার দেওয়া তথ্য থেকে ফেসবুক পোস্ট, পণ্যের বিবরণ আর গ্রাহকের উত্তর লিখে দেয়। ফিডব্যাক থেকে কাজের তালিকা টুল ক্লায়েন্টের লম্বা আলাপ থেকে কে কী করবে তার পরিষ্কার তালিকা বানায়। আর পরীক্ষার প্রশ্ন টুল প্রথম শ্রেণি থেকে ভর্তি পরীক্ষা পর্যন্ত উত্তরসহ MCQ বানিয়ে দেয়।",
  "Your chat history is saved only in your own browser. To be answered, what you type goes to the company that runs the AI model, such as Google, so leave out private details. AI can make mistakes, so check important answers before you use them.":
    "চ্যাটের ইতিহাস জমা থাকে শুধু আপনার নিজের ব্রাউজারে। তবে উত্তর দিতে আপনার লেখা যায় AI মডেলের কোম্পানির কাছে, যেমন Google, তাই ব্যক্তিগত কিছু লিখবেন না। AI ভুল করতে পারে, তাই জরুরি উত্তর ব্যবহারের আগে একবার মিলিয়ে নিন।",
  "Futels Education: the first version for coaching centres": "Futels Education: কোচিং সেন্টারের জন্য প্রথম সংস্করণ",
  "The first version of Futels Education is online as a working demo: attendance, monthly fees with receipts and exam results, on a phone.":
    "Futels Education-এর প্রথম সংস্করণ চালু, আপাতত ডেমো হিসেবে: ফোনেই হাজিরা, রসিদসহ মাসিক বেতন আর পরীক্ষার ফল।",
  "Futels Education is software for schools, madrasas, tutors and coaching centres that still run on register books and spreadsheets.":
    "যেসব স্কুল, মাদ্রাসা, টিউটর আর কোচিং সেন্টার এখনো খাতা-কলম আর এক্সেলে চলে, Futels Education তাদের জন্য।",
  "The first version covers the daily work: classes and students, attendance in a few taps, monthly fees with numbered receipts, and exam results with ranks and grades.":
    "প্রথম সংস্করণে আছে রোজকার কাজ: ক্লাস আর শিক্ষার্থী, কয়েক ট্যাপে হাজিরা, নম্বর দেওয়া রসিদসহ মাসিক বেতন, আর মেধাক্রম ও গ্রেডসহ পরীক্ষার ফল।",
  "It is a working demo with sample data for now. We are preparing a pilot with a small number of real centres before it opens to everyone.":
    "এখন এটা নমুনা তথ্য দিয়ে চলা ডেমো। সবার জন্য খোলার আগে কয়েকটা সেন্টারে চালিয়ে দেখব।",
  "Futels Technology is founded": "Futels Technology-এর যাত্রা শুরু",
  "Fuyad Hassan started Futels Technology in Bangladesh to build simple software for everyday work, in Bangla and English.":
    "বাংলা আর ইংরেজিতে রোজকার কাজের সহজ সফটওয়্যার বানাতে ফুয়াদ হাসান বাংলাদেশে Futels Technology শুরু করেন।",
  "Futels Technology (Futels, short for Future Intelligence Tools) started in September 2026 in Bangladesh.":
    "Futels Technology (Futels মানে Future Intelligence Tools) বাংলাদেশে যাত্রা শুরু করে ২০২৬ সালের সেপ্টেম্বরে।",
  "The idea is simple: build small, clear software for the everyday work of schools, farmers and small businesses, in Bangla and English, and build websites and apps for businesses that need them.":
    "ভাবনাটা সহজ: স্কুল, কৃষক আর ছোট ব্যবসার রোজকার কাজের জন্য বাংলা আর ইংরেজিতে ছোট, সহজ সফটওয়্যার বানানো, আর যে ব্যবসার দরকার তাদের ওয়েবসাইট আর অ্যাপ বানিয়ে দেওয়া।",
  "Futels was founded by Fuyad Hassan, a software engineering student and full-stack and machine-learning developer.":
    "Futels প্রতিষ্ঠা করেছেন ফুয়াদ হাসান, সফটওয়্যার ইঞ্জিনিয়ারিংয়ের শিক্ষার্থী এবং ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার।",
  "About the founder": "প্রতিষ্ঠাতার কথা",
  "Meet the founder: Fuyad Hassan": "পরিচয় করিয়ে দিই: প্রতিষ্ঠাতা ফুয়াদ হাসান",
  "Futels now has a page about its founder and CEO, Fuyad Hassan, with his background and the profiles that show who is behind the company.":
    "Futels-এর প্রতিষ্ঠাতা ও সিইও ফুয়াদ হাসানকে নিয়ে এখন একটা আলাদা পাতা আছে: তাঁর পরিচয় আর যেসব প্রোফাইলে দেখা যায় কোম্পানির পেছনে কে আছেন।",
  "Futels now has a page about its founder and CEO, Fuyad Hassan, at futels.com/founder. It says who he is, what he does at Futels and what he has built.":
    "Futels-এর প্রতিষ্ঠাতা ও সিইও ফুয়াদ হাসানকে নিয়ে futels.com/founder-এ এখন একটা পাতা আছে। সেখানে লেখা আছে তিনি কে, Futels-এ কী করেন আর কী কী বানিয়েছেন।",
  "The page links to his profiles on LinkedIn, GitHub and Instagram, and to his portfolio, so anyone can check that a real person is behind Futels.":
    "পাতাটিতে তাঁর LinkedIn, GitHub আর Instagram প্রোফাইল এবং পোর্টফোলিওর লিংক আছে, যাতে যে কেউ দেখে নিতে পারেন Futels-এর পেছনে সত্যিই একজন মানুষ আছেন।",
  "Fuyad is a software engineering student and a full-stack and machine-learning developer. He designs, builds and launches every Futels product himself.":
    "ফুয়াদ সফটওয়্যার ইঞ্জিনিয়ারিংয়ের শিক্ষার্থী এবং ফুল-স্ট্যাক ও মেশিন লার্নিং ডেভেলপার। Futels-এর প্রতিটি অ্যাপ তিনি নিজেই ডিজাইন করেন, বানান আর চালু করেন।",

  // ---- Futels Security (free website check)
  "Is your website safe?": "আপনার ওয়েবসাইট কি নিরাপদ?",
  "Type your website’s address. In about ten seconds we check its HTTPS, security settings, cookies and email protection, and tell you what to fix in plain words. Free, no sign-up.": "ওয়েবসাইটের ঠিকানা লিখুন। দশ সেকেন্ডের মতো সময়ে আমরা দেখে নিই HTTPS, নিরাপত্তার সেটিং, কুকি আর ইমেইল সুরক্ষা ঠিক আছে কি না, আর কী ঠিক করতে হবে সহজ ভাষায় বলে দিই। বিনামূল্যে, কোনো অ্যাকাউন্ট লাগবে না।",
  "This is a quick check from the outside: it only looks at what any visitor’s browser can see. It doesn’t try passwords, test your forms or touch your server, so it isn’t a full security audit.": "এটা বাইরে থেকে একটা দ্রুত পরীক্ষা: যেকোনো ভিজিটরের ব্রাউজার যা দেখতে পায়, শুধু সেটুকুই দেখে। পাসওয়ার্ড চেষ্টা করে না, ফর্ম পরীক্ষা করে না, সার্ভারেও হাত দেয় না। তাই এটা পুরো নিরাপত্তা অডিট নয়।",
  "What the free check looks at": "ফ্রি চেকে যা দেখা হয়",
  "Connection": "সংযোগ",
  "HTTPS, the certificate and its expiry date, and whether http:// sends people to https://.": "HTTPS, সার্টিফিকেট আর তার মেয়াদ, আর http:// দিয়ে ঢুকলে https://-এ পাঠায় কি না।",
  "Browser protection": "ব্রাউজারের সুরক্ষা",
  "The security headers that stop injected scripts, clickjacking and file-type tricks.": "যে নিরাপত্তা হেডারগুলো বাইরের স্ক্রিপ্ট, ক্লিকজ্যাকিং আর ফাইলের ধরন নিয়ে চালাকি আটকায়।",
  "Cookies": "কুকি",
  "Whether cookies are limited to HTTPS and kept away from other sites.": "কুকিগুলো শুধু HTTPS-এ চলে কি না, আর অন্য সাইট থেকে দূরে থাকে কি না।",
  "Email protection": "ইমেইল সুরক্ষা",
  "SPF and DMARC, which stop people sending fake email in your name.": "SPF আর DMARC, যা আপনার নামে ভুয়া ইমেইল পাঠানো আটকায়।",
  "We find the holes and fix them": "ফাঁক খুঁজে বের করি, তারপর ঠিক করি",
  "The free check is a start. When we do a security check for your business, we:": "ফ্রি চেক তো শুরু। আপনার ব্যবসার জন্য পুরো নিরাপত্তা পরীক্ষা করলে আমরা:",
  "Fix everything this check finds: HTTPS, security headers, cookies and email records": "এই চেকে যা ধরা পড়ে সব ঠিক করি: HTTPS, নিরাপত্তা হেডার, কুকি আর ইমেইল রেকর্ড",
  "Look for the common holes in sign-in, forms and admin pages (the OWASP Top 10)": "লগইন, ফর্ম আর অ্যাডমিন পেজে সাধারণ ফাঁকগুলো খুঁজি (OWASP Top 10)",
  "Update old plugins, themes and packages that have known holes": "পুরোনো প্লাগইন, থিম আর প্যাকেজ, যেগুলোর ফাঁক সবার জানা, সেগুলো আপডেট করি",
  "Turn on two-step login and backups for your team’s email and accounts": "আপনার টিমের ইমেইল আর অ্যাকাউন্টে দুই ধাপের লগইন আর ব্যাকআপ চালু করি",
  "A short report in plain words: what we found, what we fixed, what’s left": "সহজ ভাষায় ছোট একটা রিপোর্ট: কী পেয়েছি, কী ঠিক করেছি, কী বাকি",
  "We only test websites and systems you own, or that you have written permission to have tested.": "আমরা শুধু সেই ওয়েবসাইট আর সিস্টেম পরীক্ষা করি, যেগুলো আপনার নিজের, অথবা যেগুলো পরীক্ষার লিখিত অনুমতি আপনার আছে।",
  "Ask for a security check": "নিরাপত্তা পরীক্ষার জন্য যোগাযোগ করুন",
  "Keep watching your website": "ওয়েবসাইটের ওপর নজর রাখুন",
  "A check shows one day. A monthly plan checks again and again, and emails you when something changes. Early access: tell us you want it and we’ll set it up for you.": "একটা চেকে একদিনের ছবি পাওয়া যায়। মাসিক প্ল্যান বারবার চেক করে, আর কিছু বদলালে আপনাকে ইমেইল করে। এটা এখন শুরুর ধাপে: আপনি জানান, আমরা আপনার জন্য চালু করে দেব।",
  "Cancel any time. No contract.": "যখন খুশি বন্ধ করতে পারবেন। কোনো চুক্তি নেই।",
  "Website address": "ওয়েবসাইটের ঠিকানা",
  "Check my website": "আমার ওয়েবসাইট চেক করুন",
  "Checking…": "চেক হচ্ছে…",
  "Checking HTTPS, headers, cookies and email records. This takes up to 15 seconds.": "HTTPS, হেডার, কুকি আর ইমেইল রেকর্ড দেখা হচ্ছে। ১৫ সেকেন্ডের মতো লাগতে পারে।",
  "Security check for": "নিরাপত্তা চেক:",
  "checked": "চেক করা হয়েছে",
  "Score": "স্কোর",
  "Good": "ঠিক আছে",
  "Needs work": "ঠিক করা দরকার",
  "Problem": "সমস্যা",
  "Note": "জেনে রাখুন",
  "How to fix:": "যেভাবে ঠিক করবেন:",
  "Well set up. Nothing important to fix from the outside.": "ভালোভাবে সাজানো। বাইরে থেকে জরুরি কিছু ঠিক করার নেই।",
  "{count} things to fix. None of them is hard, and each one closes a real gap.": "{count}টা জিনিস ঠিক করা দরকার। কোনোটাই কঠিন নয়, আর প্রতিটা একটা সত্যিকারের ফাঁক বন্ধ করে।",
  "There’s a serious problem that visitors can see. Fix the red items first.": "একটা বড় সমস্যা আছে, যা ভিজিটররাও দেখতে পান। লাল চিহ্নের জিনিসগুলো আগে ঠিক করুন।",
  "Want us to fix these for you?": "এগুলো আমরা ঠিক করে দেব?",
  "Send us the address. We’ll fix what this check found and tell you the cost first.": "ঠিকানাটা পাঠান। এই চেকে যা পাওয়া গেছে আমরা ঠিক করে দেব, তার আগে খরচ জানিয়ে দেব।",
  "Check another site": "আরেকটা সাইট চেক করুন",
  "That doesn’t look like a website address. Try something like yourshop.com.": "এটা ওয়েবসাইটের ঠিকানা মনে হচ্ছে না। yourshop.com-এর মতো করে লিখুন।",
  "We can only check public websites, not private or internal addresses.": "আমরা শুধু সবার জন্য খোলা ওয়েবসাইট চেক করতে পারি, প্রাইভেট বা ভেতরের ঠিকানা নয়।",
  "We couldn’t reach that website. Check the address and try again.": "ওয়েবসাইটটায় পৌঁছানো গেলো না। ঠিকানাটা দেখে আবার চেষ্টা করুন।",
  "The website took too long to answer. Try again in a minute.": "ওয়েবসাইটটা উত্তর দিতে অনেক দেরি করছে। এক মিনিট পরে আবার চেষ্টা করুন।",
  "Too many checks. Please wait a minute and try again.": "অনেকবার চেক হয়ে গেছে। এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  "The site doesn’t open over HTTPS": "সাইটটা HTTPS-এ খোলে না",
  "Visitors’ passwords and messages can be read or changed on the way, and browsers mark the site “Not secure”.": "ভিজিটরদের পাসওয়ার্ড আর বার্তা পথেই কেউ পড়ে ফেলতে বা বদলে দিতে পারে, আর ব্রাউজার সাইটটাকে “Not secure” দেখায়।",
  "Turn on HTTPS. Most hosts give a free certificate (Let’s Encrypt) in one click.": "HTTPS চালু করুন। বেশিরভাগ হোস্টিং এক ক্লিকেই ফ্রি সার্টিফিকেট (Let’s Encrypt) দেয়।",
  "The site sends visitors to an insecure (HTTP) page": "সাইটটা ভিজিটরদের অনিরাপদ (HTTP) পেজে পাঠিয়ে দেয়",
  "Even when opened with https://, the site redirects to http://, so traffic isn’t encrypted.": "https:// দিয়ে খুললেও সাইটটা http://-এ পাঠিয়ে দেয়, তাই তথ্য এনক্রিপ্ট হয় না।",
  "Remove the redirect to http:// and serve every page over HTTPS.": "http://-এ পাঠানোর রিডাইরেক্টটা সরিয়ে দিন, আর সব পেজ HTTPS-এ চালান।",
  "The site opens over HTTPS": "সাইটটা HTTPS-এ খোলে",
  "Traffic between visitors and the site is encrypted.": "ভিজিটর আর সাইটের মধ্যে আদান-প্রদান এনক্রিপ্ট করা থাকে।",
  "Browsers don’t trust the certificate": "ব্রাউজার সার্টিফিকেটটাকে বিশ্বাস করে না",
  "Visitors see a full-page security warning. ({reason})": "ভিজিটররা পুরো পেজজুড়ে নিরাপত্তা সতর্কবার্তা দেখেন। ({reason})",
  "Install a valid certificate for this exact name, including the full chain from your host.": "এই নামের জন্য সঠিক সার্টিফিকেট বসান, হোস্টিং থেকে পাওয়া পুরো চেইনসহ।",
  "The certificate expires in {days} days": "সার্টিফিকেটের মেয়াদ আর {days} দিন",
  "When it expires, browsers block the site with a security warning.": "মেয়াদ শেষ হলে ব্রাউজার সতর্কবার্তা দিয়ে সাইটটা আটকে দেয়।",
  "Renew it now, and turn on automatic renewal.": "এখনই নবায়ন করুন, আর স্বয়ংক্রিয় নবায়ন চালু রাখুন।",
  "The certificate is valid": "সার্টিফিকেট ঠিক আছে",
  "Issued by {issuer}, valid for {days} more days.": "{issuer}-এর দেওয়া, আরও {days} দিন মেয়াদ আছে।",
  "http:// sends visitors to https://": "http:// দিয়ে ঢুকলে https://-এ পাঠায়",
  "Anyone who types the address without https still gets the secure site.": "কেউ https ছাড়া ঠিকানা লিখলেও নিরাপদ সাইটেই পৌঁছান।",
  "http:// doesn’t send visitors to https://": "http:// দিয়ে ঢুকলে https://-এ পাঠায় না",
  "People who type the address without https stay on the insecure version.": "যাঁরা https ছাড়া ঠিকানা লেখেন, তাঁরা অনিরাপদ সংস্করণেই থেকে যান।",
  "Add a permanent (301) redirect from http:// to https://.": "http:// থেকে https://-এ স্থায়ী (301) রিডাইরেক্ট যোগ করুন।",
  "Browsers aren’t told to always use HTTPS (HSTS)": "ব্রাউজারকে সবসময় HTTPS ব্যবহার করতে বলা নেই (HSTS)",
  "On public Wi-Fi, someone can catch the first insecure request and redirect visitors to a fake page.": "পাবলিক ওয়াই-ফাইতে কেউ প্রথম অনিরাপদ অনুরোধটা ধরে ফেলে ভিজিটরকে ভুয়া পেজে নিয়ে যেতে পারে।",
  "Send the header Strict-Transport-Security: max-age=31536000; includeSubDomains": "এই হেডারটা পাঠান: Strict-Transport-Security: max-age=31536000; includeSubDomains",
  "HSTS is on, but only for a short time": "HSTS চালু আছে, তবে অল্প সময়ের জন্য",
  "It lasts {days} days; at least 180 days is recommended.": "এটা {days} দিন থাকে; অন্তত ১৮০ দিন রাখা ভালো।",
  "Raise max-age to 31536000 (one year).": "max-age বাড়িয়ে 31536000 (এক বছর) করুন।",
  "Browsers are told to always use HTTPS (HSTS)": "ব্রাউজারকে সবসময় HTTPS ব্যবহার করতে বলা আছে (HSTS)",
  "Visitors can’t be quietly moved to an insecure version.": "ভিজিটরকে চুপিচুপি অনিরাপদ সংস্করণে সরিয়ে নেওয়া যায় না।",
  "There’s a Content Security Policy, but it allows inline scripts": "Content Security Policy আছে, কিন্তু ইনলাইন স্ক্রিপ্টের অনুমতি দেওয়া",
  "With 'unsafe-inline', an injected script can still run, which weakens the protection a lot.": "'unsafe-inline' থাকলে বাইরে থেকে ঢোকানো স্ক্রিপ্টও চলতে পারে, তাতে সুরক্ষা অনেকটাই দুর্বল হয়ে যায়।",
  "Use nonces or hashes for your own scripts and remove 'unsafe-inline' from script-src.": "নিজের স্ক্রিপ্টের জন্য nonce বা hash ব্যবহার করুন, আর script-src থেকে 'unsafe-inline' সরিয়ে দিন।",
  "A Content Security Policy limits which scripts can run": "Content Security Policy ঠিক করে দেয় কোন স্ক্রিপ্ট চলবে",
  "This makes injected scripts (XSS) much harder to use.": "এতে বাইরে থেকে স্ক্রিপ্ট ঢুকিয়ে (XSS) ক্ষতি করা অনেক কঠিন হয়ে যায়।",
  "No Content Security Policy for scripts": "স্ক্রিপ্টের জন্য কোনো Content Security Policy নেই",
  "If an attacker manages to inject a script, nothing stops the browser from running it.": "হামলাকারী কোনোভাবে একটা স্ক্রিপ্ট ঢোকাতে পারলে ব্রাউজারকে সেটা চালাতে বাধা দেওয়ার কিছু নেই।",
  "Add a Content-Security-Policy header with script-src (start in Report-Only mode to test).": "script-src সহ একটা Content-Security-Policy হেডার যোগ করুন (পরীক্ষার জন্য আগে Report-Only মোডে শুরু করুন)।",
  "Other sites can’t embed this site in a frame": "অন্য সাইট এই সাইটটাকে ফ্রেমে বসাতে পারে না",
  "This blocks clickjacking, where a fake page tricks people into clicking your buttons.": "এতে ক্লিকজ্যাকিং আটকায়, যেখানে ভুয়া পেজ কৌশলে মানুষকে দিয়ে আপনার বাটনে ক্লিক করায়।",
  "Other sites can embed this site in a frame": "অন্য সাইট এই সাইটটাকে ফ্রেমে বসাতে পারে",
  "A fake page could show your site invisibly and trick visitors into clicking buttons (clickjacking).": "ভুয়া কোনো পেজ আপনার সাইটটা অদৃশ্যভাবে দেখিয়ে ভিজিটরকে দিয়ে বাটনে ক্লিক করিয়ে নিতে পারে (ক্লিকজ্যাকিং)।",
  "Send Content-Security-Policy: frame-ancestors 'self' (or X-Frame-Options: DENY).": "Content-Security-Policy: frame-ancestors 'self' পাঠান (অথবা X-Frame-Options: DENY)।",
  "Browsers won’t guess file types": "ব্রাউজার ফাইলের ধরন আন্দাজ করে না",
  "X-Content-Type-Options: nosniff is set.": "X-Content-Type-Options: nosniff দেওয়া আছে।",
  "Browsers may guess file types": "ব্রাউজার ফাইলের ধরন আন্দাজ করতে পারে",
  "An uploaded file could be treated as a script if the browser guesses its type.": "ব্রাউজার আন্দাজ করলে আপলোড করা কোনো ফাইলকে স্ক্রিপ্ট ভেবে চালিয়ে দিতে পারে।",
  "Send X-Content-Type-Options: nosniff": "X-Content-Type-Options: nosniff পাঠান",
  "Page addresses aren’t leaked to other sites": "পেজের ঠিকানা অন্য সাইটে ফাঁস হয় না",
  "Referrer-Policy is {policy}.": "Referrer-Policy হলো {policy}।",
  "No strict Referrer-Policy": "কড়া Referrer-Policy নেই",
  "Full page addresses (which can include private links) may be sent to other sites. Modern browsers are fairly safe by default.": "পুরো পেজের ঠিকানা (যাতে প্রাইভেট লিংকও থাকতে পারে) অন্য সাইটে চলে যেতে পারে। তবে নতুন ব্রাউজারগুলো নিজে থেকেই মোটামুটি নিরাপদ।",
  "Send Referrer-Policy: strict-origin-when-cross-origin": "Referrer-Policy: strict-origin-when-cross-origin পাঠান",
  "The server shows its software versions": "সার্ভার তার সফটওয়্যারের ভার্সন দেখিয়ে দেয়",
  "It announces {versions}. Attackers use this to look up known holes in that exact version.": "এটা জানিয়ে দেয় {versions}। হামলাকারীরা ঠিক এই ভার্সনের জানা ফাঁক খুঁজতে এটা কাজে লাগায়।",
  "Hide version numbers (for example server_tokens off in nginx, expose_php = Off in PHP).": "ভার্সন নম্বর লুকিয়ে রাখুন (যেমন nginx-এ server_tokens off, PHP-তে expose_php = Off)।",
  "No software versions shown": "সফটওয়্যারের ভার্সন দেখায় না",
  "The server doesn’t announce what it runs or which version.": "সার্ভার কী চালায় বা কোন ভার্সন, তা জানিয়ে দেয় না।",
  "{count} cookie(s) are missing safety flags": "{count}টা কুকিতে নিরাপত্তার ফ্ল্যাগ নেই",
  "{names} should be marked Secure (HTTPS only) and SameSite (not sent from other sites).": "{names}-এ Secure (শুধু HTTPS) আর SameSite (অন্য সাইট থেকে পাঠানো যাবে না) দেওয়া উচিত।",
  "Set cookies with Secure; SameSite=Lax (and HttpOnly for sign-in cookies).": "কুকিতে Secure; SameSite=Lax দিন (লগইনের কুকিতে HttpOnly-ও)।",
  "Cookies are set safely": "কুকিগুলো নিরাপদভাবে সেট করা",
  "They’re limited to HTTPS and aren’t sent from other sites.": "এগুলো শুধু HTTPS-এ চলে, আর অন্য সাইট থেকে পাঠানো যায় না।",
  "No cookies on the first page": "প্রথম পেজে কোনো কুকি নেই",
  "Nothing to check here; sign-in pages may set their own.": "এখানে দেখার কিছু নেই; লগইন পেজ নিজের কুকি রাখতে পারে।",
  "SPF lists who may send email for {domain}": "{domain}-এর হয়ে কে ইমেইল পাঠাতে পারবে, SPF-এ তা লেখা আছে",
  "Receivers can tell real mail from fakes.": "যিনি ইমেইল পান, তিনি আসল আর ভুয়া আলাদা করতে পারেন।",
  "No SPF record for {domain}": "{domain}-এর কোনো SPF রেকর্ড নেই",
  "Anyone can send email that looks like it comes from your domain, and real mail is more likely to land in spam.": "যে কেউ এমন ইমেইল পাঠাতে পারে, যা দেখে মনে হয় আপনার ডোমেইন থেকে এসেছে। আর আপনার আসল ইমেইলও স্প্যামে যাওয়ার সম্ভাবনা বাড়ে।",
  "Add a TXT record starting with v=spf1 that lists your email provider (your provider’s help page shows the exact line).": "v=spf1 দিয়ে শুরু একটা TXT রেকর্ড যোগ করুন, তাতে আপনার ইমেইল সার্ভিসের নাম থাকবে (ঠিক কী লিখতে হবে, সার্ভিসের হেল্প পেজে দেওয়া থাকে)।",
  "No DMARC record for {domain}": "{domain}-এর কোনো DMARC রেকর্ড নেই",
  "Without DMARC, fake emails in your name (phishing) usually still get delivered.": "DMARC না থাকলে আপনার নামে পাঠানো ভুয়া ইমেইল (ফিশিং) সাধারণত পৌঁছে যায়।",
  "Add a TXT record at _dmarc.{domain}: v=DMARC1; p=quarantine; rua=mailto:you@{domain}": "_dmarc.{domain}-এ একটা TXT রেকর্ড যোগ করুন: v=DMARC1; p=quarantine; rua=mailto:you@{domain}",
  "DMARC is only watching (p=none)": "DMARC শুধু নজর রাখছে (p=none)",
  "Fake emails in your name are reported but still delivered.": "আপনার নামে ভুয়া ইমেইলের খবর পাওয়া যায়, কিন্তু সেগুলো পৌঁছেও যায়।",
  "Once reports look clean, change p=none to p=quarantine, then p=reject.": "রিপোর্ট ঠিকঠাক দেখালে p=none বদলে p=quarantine করুন, পরে p=reject।",
  "DMARC tells receivers to block fake email": "DMARC ভুয়া ইমেইল আটকাতে বলে দেয়",
  "Policy: {policy}.": "নিয়ম: {policy}।",
  "Check your website for free in about ten seconds. Then we fix the holes we find, before someone else finds them.": "দশ সেকেন্ডে বিনামূল্যে আপনার ওয়েবসাইট চেক করুন। তারপর যে ফাঁক পাওয়া যায়, অন্য কেউ খুঁজে পাওয়ার আগেই আমরা ঠিক করে দিই।",
  "Check your website free": "ফ্রিতে ওয়েবসাইট চেক করুন",
  // ---- Futels Security: more checks and the animated page
  "Type your website’s address. In about ten seconds we check its HTTPS, security settings, page, cookies and email protection, and tell you what to fix in plain words. Free, no sign-up.": "ওয়েবসাইটের ঠিকানা লিখুন। দশ সেকেন্ডের মতো সময়ে আমরা দেখে নিই HTTPS, নিরাপত্তার সেটিং, পেজ, কুকি আর ইমেইল সুরক্ষা ঠিক আছে কি না, আর কী ঠিক করতে হবে সহজ ভাষায় বলে দিই। বিনামূল্যে, কোনো অ্যাকাউন্ট লাগবে না।",
  "Type your address": "ঠিকানা লিখুন",
  "Your shop, school or company website. Nothing to install, no account.": "আপনার দোকান, স্কুল বা প্রতিষ্ঠানের ওয়েবসাইট। কিছু ইনস্টল করতে হবে না, অ্যাকাউন্টও লাগবে না।",
  "We look from the outside": "আমরা বাইরে থেকে দেখি",
  "The same things a visitor’s browser sees: the connection, settings, page and email records.": "একজন ভিজিটরের ব্রাউজার যা দেখে, ঠিক সেটুকুই: সংযোগ, সেটিং, পেজ আর ইমেইল রেকর্ড।",
  "Fix what matters": "জরুরিটা আগে ঠিক করুন",
  "Each problem comes with what it means and how to fix it, most urgent first.": "প্রতিটা সমস্যার সাথে থাকে এর মানে কী আর কীভাবে ঠিক করবেন, সবচেয়ে জরুরিটা সবার আগে।",
  "HTTPS, the certificate and its expiry, the TLS version, and whether http:// sends people to https://.": "HTTPS, সার্টিফিকেট আর তার মেয়াদ, TLS ভার্সন, আর http:// দিয়ে ঢুকলে https://-এ পাঠায় কি না।",
  "The security headers that stop injected scripts, clickjacking, file-type tricks and camera or location requests.": "যে নিরাপত্তা হেডারগুলো বাইরের স্ক্রিপ্ট, ক্লিকজ্যাকিং, ফাইলের ধরন নিয়ে চালাকি আর ক্যামেরা বা লোকেশন চাওয়া আটকায়।",
  "Page content": "পেজের ভেতরের জিনিস",
  "Insecure http:// files and forms, code loaded from other websites, and a contact for reporting holes.": "অনিরাপদ http:// ফাইল আর ফর্ম, অন্য ওয়েবসাইট থেকে আনা কোড, আর ফাঁক জানানোর জন্য যোগাযোগের ঠিকানা।",
  "Is it safe to check a website?": "ওয়েবসাইট চেক করা কি নিরাপদ?",
  "Yes. The check only reads what any browser sees when it opens the site. It doesn’t log in, fill in forms or try any attack, so it can’t harm the site.": "হ্যাঁ। যেকোনো ব্রাউজার সাইট খুললে যা দেখে, চেকটা শুধু সেটুকুই পড়ে। লগইন করে না, ফর্ম পূরণ করে না, কোনো হামলাও চেষ্টা করে না, তাই সাইটের কোনো ক্ষতি হয় না।",
  "Do you keep the results?": "আপনারা কি ফলাফল রেখে দেন?",
  "No. We don’t save which sites you check. A result is kept for five minutes only, so checking the same site again is quick. Your recent checks are remembered in your own browser.": "না। আপনি কোন সাইট চেক করলেন, আমরা তা রাখি না। একটা ফলাফল শুধু পাঁচ মিনিট থাকে, যাতে একই সাইট আবার চেক করলে তাড়াতাড়ি হয়। আপনার সাম্প্রতিক চেকগুলো শুধু আপনার নিজের ব্রাউজারে মনে রাখা থাকে।",
  "My site got a low grade. Is it hacked?": "আমার সাইটের গ্রেড কম এসেছে। তাহলে কি হ্যাক হয়েছে?",
  "Not necessarily. The grade shows how well the site is protected, not whether it has been attacked. Most problems take minutes to fix.": "তা নয়। গ্রেড দেখায় সাইটটা কতটা সুরক্ষিত, হামলা হয়েছে কি না তা নয়। বেশিরভাগ সমস্যা কয়েক মিনিটেই ঠিক করা যায়।",
  "What does a full security check cost?": "পুরো নিরাপত্তা পরীক্ষার খরচ কত?",
  "It depends on the site. Send us the address and what it does, and we’ll tell you the cost before we start.": "সাইটের ওপর নির্ভর করে। ঠিকানা আর সাইটটা কী কাজ করে জানান, কাজ শুরুর আগেই খরচ জানিয়ে দেব।",
  "Try:": "চেষ্টা করে দেখুন:",
  "Your recent checks:": "আপনার সাম্প্রতিক চেক:",
  "Finding the website": "ওয়েবসাইটটা খোঁজা হচ্ছে",
  "Checking the connection and certificate": "সংযোগ আর সার্টিফিকেট দেখা হচ্ছে",
  "Reading the security settings": "নিরাপত্তার সেটিং পড়া হচ্ছে",
  "Looking at the page and cookies": "পেজ আর কুকি দেখা হচ্ছে",
  "Checking email protection": "ইমেইল সুরক্ষা দেখা হচ্ছে",
  "problems": "সমস্যা",
  "to improve": "ঠিক করা দরকার",
  "good": "ঠিক আছে",
  "notes": "জেনে রাখুন",
  "All": "সব",
  "To fix": "ঠিক করতে হবে",
  "Notes": "জেনে রাখুন",
  "Copy report": "রিপোর্ট কপি করুন",
  "Report copied": "রিপোর্ট কপি হয়েছে",
  "Share link": "লিংক শেয়ার করুন",
  "Link copied": "লিংক কপি হয়েছে",
  "Nothing in this list.": "এই তালিকায় কিছু নেই।",
  "The connection uses an old, broken version of TLS ({version})": "সংযোগে TLS-এর পুরোনো, দুর্বল ভার্সন ব্যবহার হচ্ছে ({version})",
  "TLS 1.0 and 1.1 have known weaknesses and modern browsers refuse them.": "TLS 1.0 আর 1.1-এর দুর্বলতা সবার জানা, তাই নতুন ব্রাউজারগুলো এগুলো মানে না।",
  "Turn on TLS 1.2 and 1.3 on your server or host, and turn off 1.0 and 1.1.": "সার্ভার বা হোস্টিংয়ে TLS 1.2 আর 1.3 চালু করুন, আর 1.0 ও 1.1 বন্ধ করে দিন।",
  "A modern encryption version is used ({version})": "আধুনিক এনক্রিপশন ব্যবহার হচ্ছে ({version})",
  "TLS 1.3 is the newest and fastest version.": "TLS 1.3 সবচেয়ে নতুন আর দ্রুত ভার্সন।",
  "TLS 1.2 is still safe; 1.3 is a little faster and stronger.": "TLS 1.2 এখনো নিরাপদ; 1.3 আরেকটু দ্রুত আর শক্তিশালী।",
  "Only chosen authorities may issue certificates": "শুধু বাছাই করা প্রতিষ্ঠানই সার্টিফিকেট দিতে পারে",
  "A CAA record names who can issue certificates for {domain}: {issuers}.": "{domain}-এর জন্য কারা সার্টিফিকেট দিতে পারবে, CAA রেকর্ডে তা লেখা আছে: {issuers}।",
  "Any authority may issue certificates for {domain}": "{domain}-এর জন্য যেকোনো প্রতিষ্ঠান সার্টিফিকেট দিতে পারে",
  "A CAA record would stop a careless or tricked authority from issuing a certificate for your domain to someone else.": "CAA রেকর্ড থাকলে কোনো প্রতিষ্ঠান ভুল করে বা প্রতারিত হয়ে আপনার ডোমেইনের সার্টিফিকেট অন্য কাউকে দিতে পারে না।",
  "Add a CAA record, for example: 0 issue \"letsencrypt.org\" (name the authority your host uses).": "একটা CAA রেকর্ড যোগ করুন, যেমন: 0 issue \"letsencrypt.org\" (আপনার হোস্টিং যে প্রতিষ্ঠান ব্যবহার করে, তার নাম দিন)।",
  "Hide version numbers (for example server_tokens off in nginx, expose_php = Off in PHP, or remove the generator tag in WordPress).": "ভার্সন নম্বর লুকিয়ে রাখুন (যেমন nginx-এ server_tokens off, PHP-তে expose_php = Off, বা WordPress-এর generator ট্যাগ সরিয়ে দিন)।",
  "Camera, microphone and location are switched off unless needed": "দরকার না হলে ক্যামেরা, মাইক্রোফোন আর লোকেশন বন্ধ থাকে",
  "A Permissions-Policy stops scripts on the page from asking for them.": "Permissions-Policy থাকায় পেজের স্ক্রিপ্ট এগুলো চাইতে পারে না।",
  "No Permissions-Policy": "কোনো Permissions-Policy নেই",
  "Scripts on the page (including other companies’ scripts) could ask visitors for the camera, microphone or location.": "পেজের স্ক্রিপ্ট (অন্য কোম্পানির স্ক্রিপ্টসহ) ভিজিটরের কাছে ক্যামেরা, মাইক্রোফোন বা লোকেশন চাইতে পারে।",
  "Send Permissions-Policy: camera=(), microphone=(), geolocation=()": "Permissions-Policy: camera=(), microphone=(), geolocation=() পাঠান",
  "{count} script(s) or style(s) load over insecure http://": "{count}টা স্ক্রিপ্ট বা স্টাইল অনিরাপদ http:// দিয়ে আসে",
  "Browsers block these, so parts of the page break, and on old browsers an attacker could swap them for their own code. First one: {example}": "ব্রাউজার এগুলো আটকে দেয়, ফলে পেজের কিছু অংশ কাজ করে না। আর পুরোনো ব্রাউজারে হামলাকারী এগুলো বদলে নিজের কোড বসাতে পারে। প্রথমটা: {example}",
  "Change these addresses to https:// (or remove them).": "এই ঠিকানাগুলো https:// করে দিন (অথবা সরিয়ে ফেলুন)।",
  "{count} image(s) or media load over insecure http://": "{count}টা ছবি বা মিডিয়া অনিরাপদ http:// দিয়ে আসে",
  "Browsers show a warning, and the files can be swapped on the way. First one: {example}": "ব্রাউজার সতর্কবার্তা দেখায়, আর পথেই ফাইলগুলো বদলে দেওয়া যায়। প্রথমটা: {example}",
  "Change these addresses to https://.": "এই ঠিকানাগুলো https:// করে দিন।",
  "Everything on the page loads over HTTPS": "পেজের সবকিছু HTTPS দিয়ে আসে",
  "No insecure (mixed) content was found.": "কোনো অনিরাপদ (মিক্সড) কনটেন্ট পাওয়া যায়নি।",
  "A form sends what people type over insecure http://": "একটা ফর্ম মানুষের লেখা তথ্য অনিরাপদ http:// দিয়ে পাঠায়",
  "Anything typed into it, like names, phone numbers or passwords, can be read on the way. It sends to {target}": "এতে যা লেখা হয়, যেমন নাম, ফোন নম্বর বা পাসওয়ার্ড, পথেই কেউ পড়ে ফেলতে পারে। এটা পাঠায় এখানে: {target}",
  "Make the form send to an https:// address.": "ফর্মটা যেন https:// ঠিকানায় পাঠায়, সেভাবে ঠিক করুন।",
  "Forms on the page send securely": "পেজের ফর্মগুলো নিরাপদে পাঠায়",
  "No form sends to an insecure http:// address.": "কোনো ফর্ম অনিরাপদ http:// ঠিকানায় পাঠায় না।",
  "The page runs code from {count} other website(s)": "পেজটা আরও {count}টা ওয়েবসাইটের কোড চালায়",
  "{hosts}. Each one can read and change everything on your page, so if one is hacked, your site is too.": "{hosts}। এদের প্রত্যেকে আপনার পেজের সবকিছু পড়তে আর বদলাতে পারে, তাই এদের কোনোটা হ্যাক হলে আপনার সাইটও বিপদে পড়ে।",
  "Remove scripts you don’t need, and load the rest from trusted, well-known services only.": "যে স্ক্রিপ্ট দরকার নেই সেগুলো সরিয়ে দিন, বাকিগুলো শুধু বিশ্বস্ত, পরিচিত সেবা থেকে আনুন।",
  "No code from other websites on this page": "এই পেজে অন্য ওয়েবসাইটের কোনো কোড নেই",
  "Every script comes from the site itself.": "সব স্ক্রিপ্ট সাইটের নিজের।",
  "There’s a contact for reporting security holes": "নিরাপত্তার ফাঁক জানানোর জন্য যোগাযোগের ঠিকানা আছে",
  "security.txt lists: {contact}": "security.txt-এ লেখা আছে: {contact}",
  "No security.txt contact": "security.txt-এ কোনো যোগাযোগের ঠিকানা নেই",
  "People who find a hole in your site don’t know where to tell you, so they may give up or post it publicly.": "কেউ আপনার সাইটে ফাঁক খুঁজে পেলে কোথায় জানাবে বুঝতে পারে না, তাই হয়তো জানায়ই না, বা সবার সামনে প্রকাশ করে দেয়।",
  "Publish /.well-known/security.txt with a line like Contact: mailto:security@yourdomain.com and an Expires: date.": "/.well-known/security.txt ফাইল প্রকাশ করুন, তাতে Contact: mailto:security@yourdomain.com-এর মতো একটা লাইন আর একটা Expires: তারিখ দিন।",

  // ---- finance page
  "Money planning and finance tools for small businesses": "ছোট ব্যবসার টাকার পরিকল্পনা আর হিসাবের সফটওয়্যার",
  "Money planning and finance tools for small businesses.": "ছোট ব্যবসার টাকার পরিকল্পনা আর হিসাবের সফটওয়্যার।",
  "Budgets, cash flow, pricing and simple bookkeeping, planned with you. Finance software tools, like invoices paid by bKash or Nagad, are on the way.":
    "বাজেট, টাকা আসা-যাওয়া, দাম ঠিক করা আর সহজে হিসাব রাখা, আপনার সাথে বসে পরিকল্পনা করি। বিকাশ বা নগদে টাকা নেওয়ার বিলের মতো হিসাবের সফটওয়্যারও আসছে।",
  "See Futels Finance": "Futels Finance দেখুন",
  "See Futels Developer": "Futels Developer দেখুন",
  "Made for how": "কাজের ধরন বুঝে বানানো,",
  "Bangladesh works.": "বাংলাদেশের জন্য।",
  "Bangla first.": "আগে বাংলা।",
  "Guardians, farmers and learners see everything in Bangla, in plain everyday words.": "অভিভাবক, কৃষক আর শিক্ষার্থী সবকিছু বাংলায় দেখেন, রোজকার সহজ ভাষায়।",
  "Works on any phone.": "যেকোনো ফোনে চলে।",
  "Futels Education and Futels AI open in your browser, with nothing to install.": "Futels Education আর Futels AI ব্রাউজারেই খোলে, কিছু ইনস্টল করতে হয় না।",
  "Your data stays yours.": "আপনার তথ্য আপনারই।",
  "Futels Shield keeps everything on your phone, and Futels Education lets you download your data any time.": "Futels Shield সবকিছু আপনার ফোনেই রাখে, আর Futels Education থেকে আপনার তথ্য যখন খুশি নামিয়ে নিতে পারেন।",
  "We help you plan your business’s money: budgets, cash flow, prices and simple bookkeeping. And we’re building software tools that make it easy every day.":
    "আপনার ব্যবসার টাকার পরিকল্পনায় আমরা সাহায্য করি: বাজেট, টাকা আসা-যাওয়ার হিসাব, দাম ঠিক করা আর সহজভাবে হিসাব রাখা। সাথে এমন সফটওয়্যার বানাচ্ছি, যাতে রোজকার হিসাব সহজ হয়।",
  "Finance planning": "টাকার পরিকল্পনা",
  "Available now. We sit down with your numbers and give you a clear, written plan.": "এখনই পাওয়া যাচ্ছে। আপনার হিসাব নিয়ে বসে আমরা একটা পরিষ্কার, লেখা পরিকল্পনা দিই।",
  "Planning": "পরিকল্পনা",
  "Available now": "এখনই পাওয়া যাচ্ছে",
  "Budget and business plan": "বাজেট আর ব্যবসার পরিকল্পনা",
  "A yearly budget and a business plan you can show a bank or an investor.": "বছরের বাজেট আর ব্যবসার পরিকল্পনা, যা ব্যাংক বা বিনিয়োগকারীকে দেখাতে পারবেন।",
  "Income and cost forecast": "আয় আর খরচের আগাম হিসাব",
  "When you’ll break even": "কবে থেকে লাভ শুরু হবে",
  "Plan for a loan or investment": "ঋণ বা বিনিয়োগের পরিকল্পনা",
  "Cash flow planning":
    "টাকা আসা-যাওয়ার পরিকল্পনা",
  "Know weeks ahead when money comes in and when it goes out, so you’re never caught short.": "কবে টাকা আসবে আর কবে যাবে, কয়েক সপ্তাহ আগেই জানুন, যাতে হঠাৎ টাকার টান না পড়ে।",
  "Month-by-month cash flow sheet":
    "প্রতি মাসে টাকা আসা-যাওয়ার হিসাব",
  "A plan for bills and due dates": "বিল আর পরিশোধের তারিখের পরিকল্পনা",
  "Early warning before money runs low": "টাকা কমে যাওয়ার আগেই সতর্কতা",
  "Pricing and costing": "দাম আর খরচের হিসাব",
  "Find out what each product or service really costs you, and set prices that leave a profit.": "প্রতিটা পণ্য বা সেবায় আসলে কত খরচ হয় জানুন, আর এমন দাম ঠিক করুন যাতে লাভ থাকে।",
  "Cost of each item or service": "প্রতিটা পণ্য বা সেবার খরচ",
  "Profit on each sale": "প্রতি বিক্রিতে লাভ",
  "A review of your price list": "আপনার দামের তালিকা যাচাই",
  "Bookkeeping setup": "হিসাব রাখার ব্যবস্থা",
  "A simple way to record sales, expenses and dues, in a notebook, Excel or software.": "বিক্রি, খরচ আর বাকি লিখে রাখার সহজ ব্যবস্থা, খাতায়, এক্সেলে বা সফটওয়্যারে।",
  "Clear categories for your money":
    "কোন টাকা কোন খাতে, পরিষ্কার ভাগ",
  "A monthly report you can read": "সহজে বোঝা যায় এমন মাসিক রিপোর্ট",
  "Training for you and your staff": "আপনার আর কর্মীদের জন্য প্রশিক্ষণ",
  "Software tools": "সফটওয়্যার",
  "Simple apps for your business’s money. The first ones are being planned now, and custom tools can be built for you today.": "ব্যবসার টাকার হিসাবের সহজ অ্যাপ। প্রথমগুলোর পরিকল্পনা চলছে, আর আপনার জন্য নিজস্ব টুল আজই বানিয়ে দেওয়া যায়।",
  "Software": "সফটওয়্যার",
  "Coming soon": "শীঘ্রই আসছে",
  "Invoices and payments":
    "বিল (ইনভয়েস) আর পেমেন্ট",
  "Send invoices and get paid by card, bKash or Nagad through SSLCommerz. Your money never sits with Futels.":
    "গ্রাহককে বিল পাঠান, আর SSLCommerz দিয়ে কার্ড, বিকাশ বা নগদে টাকা নিন। আপনার টাকা কখনো Futels-এর কাছে জমা থাকে না।",
  "Invoice in a minute":
    "এক মিনিটে বিল তৈরি",
  "Pay by card, bKash or Nagad": "কার্ড, বিকাশ বা নগদে পেমেন্ট",
  "See who has paid": "কে টাকা দিয়েছে দেখুন",
  "Expenses and dues": "খরচ আর বাকি",
  "Record every expense and see who still owes you, with reminders when payments are late.": "প্রতিটা খরচ লিখে রাখুন, আর কার কাছে টাকা পাওনা দেখুন, দেরি হলে মনে করিয়ে দেওয়াসহ।",
  "Expenses by category": "খাত অনুযায়ী খরচ",
  "Dues list with reminders": "মনে করিয়ে দেওয়াসহ বাকির তালিকা",
  "Monthly summary": "মাসের সারসংক্ষেপ",
  "Cash flow dashboard":
    "টাকার হিসাব, এক স্ক্রিনে",
  "Money in, money out and what’s left, on one screen, updated as you go.":
    "কত টাকা এলো, কত গেলো আর কত রইলো, এক স্ক্রিনে, সাথে সাথে আপডেট হয়।",
  "This month at a glance": "এক নজরে এই মাস",
  "Compare with last month": "গত মাসের সাথে তুলনা",
  "Works on any phone": "যেকোনো ফোনে চলে",
  "Custom finance tools": "নিজস্ব হিসাবের টুল",
  "Need something specific, like a loan register, payroll sheet or stock valuation? Futels Developer builds it for you.": "নির্দিষ্ট কিছু লাগবে, যেমন ঋণের খাতা, বেতনের শিট বা স্টকের হিসাব? Futels Developer আপনার জন্য বানিয়ে দেবে।",
  "Made for how you work": "আপনার কাজের ধরন মেনে বানানো",
  "Cost and time agreed before we start": "কাজ শুরুর আগেই খরচ আর সময় ঠিক করা",
  "Your data stays yours": "আপনার তথ্য আপনারই থাকে",
  "Ask for a custom tool": "নিজস্ব টুল চান",
  "Tell us about your business": "আপনার ব্যবসার কথা বলুন",
  "What you sell, how money comes in and goes out, and what worries you most.": "কী বিক্রি করেন, টাকা কীভাবে আসে আর যায়, আর সবচেয়ে বড় চিন্তা কী।",
  "We look at your numbers": "আমরা আপনার হিসাব দেখি",
  "We study your figures and come back with a written plan, and a quote for any extra work.": "আপনার হিসাব দেখে আমরা একটা লেখা পরিকল্পনা দিই, আর বাড়তি কাজ লাগলে তার খরচ জানাই।",
  "Put the plan to work": "পরিকল্পনা কাজে লাগান",
  "We set up the sheets or software and show your team how to use them.": "শিট বা সফটওয়্যার সাজিয়ে দিই, আর আপনার লোকদের দেখিয়ে দিই কীভাবে চালাতে হয়।",
  "To be clear: we help with business planning and bookkeeping. We don’t give investment advice, and for tax returns or audits you’ll still need a licensed accountant or tax adviser.": "পরিষ্কার করে বলি: আমরা ব্যবসার পরিকল্পনা আর হিসাব রাখায় সাহায্য করি। বিনিয়োগের পরামর্শ দিই না, আর আয়কর রিটার্ন বা অডিটের জন্য লাইসেন্সধারী হিসাবরক্ষক বা কর পরামর্শক লাগবেই।",
  "Want help with your business’s money?": "ব্যবসার টাকার হিসাবে সাহায্য চান?",
  "Tell us a little about your business, and we’ll tell you how we can help, the cost and the time.": "আপনার ব্যবসার কথা একটু বলুন, আমরা জানাব কীভাবে সাহায্য করতে পারি, কত খরচ আর কত সময় লাগবে।",
  "Ask about finance planning": "টাকার পরিকল্পনা নিয়ে জানতে চান",
  "Finance planning or tools": "টাকার পরিকল্পনা বা হিসাবের টুল",

  // ---- finance page: chart and profit check
  "Try the profit check": "লাভের হিসাব করে দেখুন",
  "Cash flow, January to June":
    "টাকার আসা-যাওয়া, জানুয়ারি থেকে জুন",
  "Money in":
    "টাকা এলো",
  "Money out":
    "টাকা গেলো",
  "Balance":
    "হাতে রইলো",
  "Saved so far":
    "এ পর্যন্ত জমেছে",
  "Is your price right?": "আপনার দাম কি ঠিক আছে?",
  "Type your own numbers and see your profit and the sales you need to break even. Nothing you type leaves this page.":
    "নিজের হিসাবগুলো লিখুন। দেখুন লাভ কত, আর লোকসান না হতে মাসে কয়টা বেচতে হবে। যা লিখবেন, তা এই পেজের বাইরে কোথাও যায় না।",
  "Example numbers": "উদাহরণের সংখ্যা",
  "Cost of one item": "একটা পণ্যের খরচ",
  "Your selling price": "আপনার বিক্রির দাম",
  "Items sold in a month": "মাসে কয়টা বিক্রি হয়",
  "Fixed costs in a month":
    "মাসের বাঁধা খরচ",
  "Rent, salaries, electricity: costs you pay even if you sell nothing.": "ভাড়া, বেতন, বিদ্যুৎ: কিছু বিক্রি না হলেও যে খরচ দিতেই হয়।",
  "Profit on each item": "প্রতি পণ্যে লাভ",
  "Margin": "লাভের হার",
  "Profit in a month": "মাসে লাভ",
  "Break even at":
    "কয়টা বেচলে লোকসান থাকবে না",
  "Never, at this price": "এই দামে কখনোই না",
  "{n} items a month": "মাসে {n}টি",
  "Items you sell": "আপনার বিক্রি",
  "Break even":
    "লাভ-লোকসান সমান",
  "You make a profit each month.": "প্রতি মাসে আপনার লাভ হচ্ছে।",
  "You’re losing money each month. Sell more, cut costs or raise the price.": "প্রতি মাসে লোকসান হচ্ছে। বিক্রি বাড়ান, খরচ কমান বা দাম বাড়ান।",
  "Your price is below your cost, so every sale loses money.": "দাম খরচের চেয়ে কম, তাই প্রতিটা বিক্রিতেই লোকসান।",
  "A quick check, not financial advice. For a full plan, ask us.": "এটা দ্রুত একটা হিসাব, আর্থিক পরামর্শ নয়। পুরো পরিকল্পনার জন্য আমাদের জিজ্ঞেস করুন।",
  "Example": "উদাহরণ",

  // ---- finance page: loan helper and Bangladesh Bank help
  "Need a loan?": "লোন নিতে চান?",
  "See what you’d pay each month before you go to the bank, and which papers to take with you.": "ব্যাংকে যাওয়ার আগেই দেখে নিন প্রতি মাসে কত টাকা কিস্তি দিতে হবে, আর কোন কাগজ সাথে নেবেন।",
  "Loan amount": "লোনের পরিমাণ",
  "Interest a year": "বছরে সুদের হার",
  "Ask your bank for its rate. Small business loans usually cost more than the policy rate below.": "আপনার ব্যাংকের কাছে হারটা জেনে নিন। ছোট ব্যবসার লোনে সুদ সাধারণত নিচের পলিসি রেটের চেয়ে বেশি হয়।",
  "Months to repay": "কত মাসে শোধ করবেন",
  "Each month": "প্রতি মাসের কিস্তি",
  "Interest in total": "মোট সুদ",
  "You pay back in total": "মোট ফেরত দেবেন",
  "Loan": "লোন",
  "Interest": "সুদ",
  "{monthly} a month for {months} months": "{months} মাস ধরে প্রতি মাসে {monthly}",
  "Bangladesh Bank policy rate": "বাংলাদেশ ব্যাংকের পলিসি রেট",
  "Set on {date}. Banks lend above this rate, so ask your bank for its own.": "{date} থেকে চালু। ব্যাংকগুলো এর চেয়ে বেশি হারে লোন দেয়, তাই আপনার ব্যাংকের হারটা জেনে নিন।",
  "Papers banks usually ask for": "ব্যাংক সাধারণত যে কাগজগুলো চায়",
  "Trade licence": "ট্রেড লাইসেন্স",
  "TIN certificate (e-TIN)": "টিআইএন সার্টিফিকেট (ই-টিআইএন)",
  "National ID of the owners": "মালিকদের জাতীয় পরিচয়পত্র",
  "Bank statement for the last 6 to 12 months": "গত ৬ থেকে ১২ মাসের ব্যাংক স্টেটমেন্ট",
  "A business plan with income and costs": "আয় আর খরচসহ ব্যবসার পরিকল্পনা",
  "Guarantor details, and collateral papers if the bank asks": "জামিনদারের তথ্য, আর ব্যাংক চাইলে জামানতের কাগজ",
  "Each bank’s list is a little different, so check with yours.": "একেক ব্যাংকের তালিকা একটু আলাদা, তাই নিজের ব্যাংকে জেনে নিন।",
  "Bangladesh Bank SME Portal": "বাংলাদেশ ব্যাংকের এসএমই পোর্টাল",
  "Need a business plan for the bank?": "ব্যাংকের জন্য ব্যবসার পরিকল্পনা লাগবে?",
  "We’ll make one with you: income, costs and how you’ll repay, written the way banks want to see it.": "আপনার সাথে বসে আমরা বানিয়ে দেবো: আয়, খরচ আর কীভাবে লোন শোধ করবেন, ব্যাংক যেভাবে দেখতে চায় ঠিক সেভাবে।",
  "Ask about a business plan": "ব্যবসার পরিকল্পনা নিয়ে জানতে চান",
  "The calculator uses the usual equal monthly instalment (EMI) method. Your bank’s figure may differ a little because of fees.": "হিসাবটা সাধারণ মাসিক কিস্তির (EMI) নিয়মে করা। ফি-র কারণে আপনার ব্যাংকের হিসাব একটু আলাদা হতে পারে।",
  "Free help from Bangladesh Bank": "বাংলাদেশ ব্যাংকের বিনামূল্যের সেবা",
  "Problem with your bank?": "ব্যাংক নিয়ে সমস্যা?",
  "If your bank won’t sort out a problem with your account, a loan, a card or a fee, you can complain to Bangladesh Bank for free.": "অ্যাকাউন্ট, লোন, কার্ড বা কোনো ফি নিয়ে সমস্যা হলে আর ব্যাংক সমাধান না করলে, বাংলাদেশ ব্যাংকে বিনামূল্যে অভিযোগ করতে পারেন।",
  "This is Bangladesh Bank’s own service. Futels isn’t part of it; we just want you to know about it.": "এটা বাংলাদেশ ব্যাংকের নিজস্ব সেবা। Futels এর সাথে যুক্ত নয়, আমরা শুধু আপনাকে জানিয়ে রাখছি।",
  "Call the hotline": "হটলাইনে কল করুন",
  "Complain online": "অনলাইনে অভিযোগ",
  "Bangladesh Bank’s complaint form": "বাংলাদেশ ব্যাংকের অভিযোগ ফর্ম",
  "Complaint app": "অভিযোগের অ্যাপ",
  "Bangladesh Bank’s Android app": "বাংলাদেশ ব্যাংকের অ্যান্ড্রয়েড অ্যাপ",
  "Money left in an old account?": "পুরোনো অ্যাকাউন্টে টাকা রয়ে গেছে?",
  "Find unclaimed bank money": "দাবি না করা ব্যাংকের টাকা খুঁজুন",

  // ---- finance page: money desk, planning list, loan papers, questions
  "Calculators": "হিসাব করুন",
  "Bank loan": "ব্যাংক লোন",
  "Bank problems": "ব্যাংকে সমস্যা",
  "On this page": "এই পেজে",
  "Profit, loans and savings, worked out in one place": "লাভ, লোন আর সঞ্চয়ের হিসাব, এক জায়গায়",
  "Move the sliders and see the answer straight away. When you want a proper plan for your business, we’ll make it with you.": "স্লাইডার সরান, সাথে সাথে উত্তর দেখুন। ব্যবসার জন্য পুরো পরিকল্পনা লাগলে, আমরা আপনার সাথে বসে বানিয়ে দেবো।",
  "Profit": "লাভ",
  "Loan instalment": "লোনের কিস্তি",
  "Savings": "সঞ্চয়",
  "Example numbers. Change them to yours.": "উদাহরণের সংখ্যা। নিজের হিসাব বসিয়ে দেখুন।",
  "Worked out on your phone. Nothing you type is sent or saved.": "হিসাবটা আপনার ফোনেই হয়। যা লেখেন, তা কোথাও পাঠানো বা রাখা হয় না।",
  "A quick check, not financial advice.": "এটা দ্রুত একটা হিসাব, আর্থিক পরামর্শ নয়।",
  "Get a full plan": "পুরো পরিকল্পনা নিন",
  "Loss in a month": "মাসে লোকসান",
  "Sales": "বিক্রি",
  "Cost of goods": "পণ্যের খরচ",
  "Fixed costs": "বাঁধা খরচ",
  "Loss": "লোকসান",
  "{n} months": "{n} মাস",
  "Still owed at the end of each year": "প্রতি বছর শেষে কত বাকি থাকবে",
  "Year {n}": "বছর {n}",
  "{monthly} a month for {n} months": "{n} মাস ধরে প্রতি মাসে {monthly}",
  "Saved each month": "প্রতি মাসে জমা",
  "Profit rate a year": "বছরে মুনাফার হার",
  "Ask your bank or scheme for its rate.": "ব্যাংক বা সঞ্চয় স্কিমের কাছে হারটা জেনে নিন।",
  "For how many years": "কত বছর ধরে",
  "{n} years": "{n} বছর",
  "You’d have": "আপনার হাতে আসবে",
  "You put in": "আপনার জমা",
  "Profit earned": "মুনাফা",
  "How it grows, year by year": "বছরে বছরে কীভাবে বাড়ে",
  "{earned} more than you put in, after {n} years": "{n} বছর পর, জমার চেয়ে {earned} বেশি",
  "Banks and savings schemes take tax and fees out of the profit, so you’ll get a little less.": "ব্যাংক বা সঞ্চয় স্কিম মুনাফা থেকে কর আর ফি কেটে নেয়, তাই হাতে একটু কম আসবে।",
  "Planning with you": "আপনার সাথে বসে পরিকল্পনা",
  "What you get": "যা পাবেন",
  "Getting a bank loan": "ব্যাংক লোনের প্রস্তুতি",
  "Check the instalment in the calculator above, then get your papers ready.": "ওপরের হিসাবে কিস্তি দেখে নিন, তারপর কাগজপত্র গুছিয়ে ফেলুন।",
  "Work out your instalment": "কিস্তির হিসাব করুন",
  "Tick the papers you already have": "যে কাগজগুলো আছে, টিক দিন",
  "{done} of {total} ready": "{total}টির মধ্যে {done}টি তৈরি",
  "All ready. Take them to your bank.": "সব তৈরি। এবার ব্যাংকে নিয়ে যান।",
  "How planning works": "পরিকল্পনা যেভাবে হয়",
  "Are the calculators free?": "হিসাবগুলো কি ফ্রি?",
  "Yes. Use them as often as you like. They work on your phone, and nothing you type is sent or saved.": "হ্যাঁ। যতবার খুশি ব্যবহার করুন। হিসাবটা আপনার ফোনেই হয়, যা লেখেন তা কোথাও পাঠানো বা রাখা হয় না।",
  "Do you give investment advice?": "আপনারা কি বিনিয়োগের পরামর্শ দেন?",
  "No. We help you plan your business’s money and set up simple books. We don’t tell anyone where to invest, and for tax returns or audits you’ll need a licensed accountant or tax adviser.": "না। আমরা ব্যবসার টাকার পরিকল্পনা আর সহজে হিসাব রাখার ব্যবস্থা করে দিই। কোথায় বিনিয়োগ করবেন তা বলি না, আর আয়কর রিটার্ন বা অডিটের জন্য লাইসেন্সধারী হিসাবরক্ষক বা কর পরামর্শক লাগবে।",
  "How much does a finance plan cost?": "টাকার পরিকল্পনা করাতে কত খরচ?",
  "It depends on the size of the business and the work it needs. We tell you the price before we start, and asking is free.": "ব্যবসা কত বড় আর কতটা কাজ লাগবে, তার ওপর নির্ভর করে। কাজ শুরুর আগেই দাম জানিয়ে দিই, আর জিজ্ঞেস করতে কোনো টাকা লাগে না।",
  "What should I bring?": "সাথে কী আনতে হবে?",
  "Whatever you have: sales records, a list of your costs, bank statements, or just your notebook. We can start from a notebook.": "যা আছে তা-ই: বিক্রির হিসাব, খরচের তালিকা, ব্যাংক স্টেটমেন্ট, বা শুধু আপনার খাতা। খাতা দিয়েও শুরু করা যায়।",
};
