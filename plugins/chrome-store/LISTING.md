# Futels Shield on the Chrome Web Store

Everything the Chrome Web Store developer dashboard asks for, ready to paste.
The package to upload is `public/plugins/futels-shield-chrome.zip`. Rebuild it with `node scripts/build-plugins.mjs`.

## Store listing tab

**Name** (from the manifest): Futels Shield: scam and weather

**Summary** (from the manifest, 132 characters at most):
Check a message or link for bKash/Nagad, OTP and prize scams before you open it, and see your own union's weather.

**Category:** Privacy & Security if it's offered, otherwise Tools.

**Language:** English is the default. Add Bangla (বাংলা) as a second listing language with the Bangla description below.

**Description (English):**

Futels Shield checks a message or link for scams before you open it. It's made for Bangladesh.

• Paste an SMS, WhatsApp message or link, or right-click any link or selected text and choose "Check with Futels Shield".
• It spots fake bKash and Nagad addresses, requests for your PIN or OTP, prize and lottery bait, threats that your account will be closed, and cheap, risky web addresses.
• You get a clear verdict (Dangerous, Suspicious or No warning signs), the reasons in plain words, and what to do next.
• It also shows the weather for any union, paurashava or city area of Bangladesh, or for wherever you are once you turn that on.
• Bangla and English, switchable at any time.

Private by design: the check runs on your computer. Nothing you paste, and no page you visit, is sent to Futels or anyone else. There's no account, no analytics and no ads. Your location is used only if you tap "Use my location": it is then sent to futels.com to find which union you're in, and isn't kept. The weather is the same public forecast everyone sees on futels.com.

Futels Shield is a helper, not a guarantee. If you've already shared a PIN or OTP, call bKash on 16247 or Nagad on 16167 right away.

More: https://www.futels.com/futels-shield

**Description (Bangla):**

Futels Shield কোনো মেসেজ বা লিংক খোলার আগে যাচাই করে দেয় সেটা প্রতারণা কি না। বাংলাদেশের জন্য বানানো।

• এসএমএস, হোয়াটসঅ্যাপ মেসেজ বা লিংক পেস্ট করুন, অথবা যেকোনো লিংক বা বাছাই করা লেখায় রাইট-ক্লিক করে "Check with Futels Shield" বাছুন।
• ভুয়া বিকাশ-নগদ ঠিকানা, পিন বা ওটিপি চাওয়া, পুরস্কার-লটারির ফাঁদ, অ্যাকাউন্ট বন্ধের ভয় দেখানো আর সস্তা ঝুঁকিপূর্ণ ঠিকানা ধরে।
• পাবেন পরিষ্কার ফলাফল (বিপজ্জনক, সন্দেহজনক বা সমস্যা দেখা যায়নি), সহজ ভাষায় কারণ, আর এখন কী করবেন।
• বাংলাদেশের যেকোনো ইউনিয়ন, পৌরসভা বা শহরের এলাকার আবহাওয়াও দেখায়। চালু করলে আপনি যেখানে থাকবেন, সেখানকারটা নিজে থেকেই দেখাবে।
• বাংলা আর ইংরেজি, যখন খুশি বদলানো যায়।

গোপনীয়তা: যাচাই আপনার কম্পিউটারেই হয়। আপনি যা পেস্ট করেন বা যে পাতায় যান, তার কিছুই Futels বা অন্য কারো কাছে যায় না। কোনো অ্যাকাউন্ট, অ্যানালিটিক্স বা বিজ্ঞাপন নেই। “আমার লোকেশন ব্যবহার করুন” চাপলে তবেই আপনার লোকেশন ব্যবহার হয়: আপনি কোন ইউনিয়নে আছেন তা খুঁজতে সেটা futels.com-এ যায়, রেখে দেওয়া হয় না। আবহাওয়া হলো futels.com-এ সবাই যে সাধারণ পূর্বাভাস দেখে সেটাই।

Futels Shield সাহায্যকারী, নিশ্চয়তা নয়। পিন বা ওটিপি দিয়ে ফেললে এখনই বিকাশ ১৬২৪৭ বা নগদ ১৬১৬৭-এ ফোন করুন।

আরও জানুন: https://www.futels.com/futels-shield

**Graphics** (in this folder):
- Store icon: the 128×128 icon inside the zip (`icons/128.png`).
- Screenshots (1280×800): `shot-1-bn.png`, `shot-2-en.png`, `shot-3-bn.png`.
- Small promo tile (440×280): `promo-small.png`.
- Marquee promo tile (1400×560, optional): `marquee.png`.

**Official URL / homepage:** https://www.futels.com/futels-shield
**Support URL:** https://www.futels.com/contact

## Privacy practices tab

**Single purpose:**
Helps people in Bangladesh spot scam messages and links (fake bKash/Nagad pages, PIN/OTP requests, prize bait) before they open them, and shows the weather where they live.

**Permission justifications:**
- `activeTab`: when the person opens the popup, reads the address of the tab they're on so it can be checked for scam signs. Only that tab, only when they click.
- `contextMenus`: adds "Check this link with Futels Shield" and "Check this text with Futels Shield" to the right-click menu.
- `geolocation`: shows the weather of the union the person is in. It is off until they tap "Use my location" in the popup; from then on it is read each time they open the popup, until they choose a place from the list. The location is rounded to about 100 m and sent to futels.com only to find the union.
- `storage`: remembers the chosen language and place and keeps the last forecast, all on the device.
- Host permission `https://www.futels.com/*`: downloads the public weather forecast and the list of unions, and, only with "Use my location" on, asks which union a location is in.

**Remote code:** No, I am not using remote code. All code is in the package.

**Data usage:** tick **Location** and nothing else. (With "Use my location" on, the rounded location goes to futels.com to find the union. It isn't stored, but Google counts sending it as collecting it.) Then tick all three certifications: no selling or transfer to third parties; no use unrelated to the single purpose; no use for creditworthiness or lending.

**Privacy policy URL:** https://www.futels.com/en/privacy#chrome-extension

## Distribution tab

Visibility: Public. Regions: all regions, or at least Bangladesh.
