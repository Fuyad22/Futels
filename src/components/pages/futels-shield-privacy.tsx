import { LegalPage } from "@/components/legal-page";
import type { Lang } from "@/lib/i18n";

/** Futels Shield's privacy policy, in Bangla (/futels-shield/privacy) or English (/en/futels-shield/privacy). Keep both in step. */
export function FutelsShieldPrivacyPage({ lang }: { lang: Lang }) {
  return lang === "bn" ? <PrivacyBn /> : <PrivacyEn />;
}

function PrivacyEn() {
  return (
    <LegalPage art="privacy"
      lang="en"
      eyebrow="Futels Shield"
      title="Futels Shield privacy policy"
      updated="14 November 2026"
      intro="Futels Shield works on your phone. It does not send your messages, links or phone numbers anywhere. This page says exactly what it handles."
    >
      <h2>1. What the app handles</h2>
      <ul>
        <li>
          <strong>Messages and links you check.</strong> They are checked on your phone and are not saved or sent. They
          disappear when you clear the box or close the app. This includes text you share to the app from another app.
        </li>
        <li>
          <strong>Numbers you block.</strong> The list is kept on your phone, in the app&rsquo;s own private storage. Only
          the app can read it.
        </li>
        <li>
          <strong>The list of apps on your phone.</strong> When you run the phone checkup, the app reads which apps are
          installed and what each one is allowed to do (for example &ldquo;can read SMS&rdquo;). It does this on your phone to
          build the report you see. Nothing is saved and nothing is sent anywhere.
        </li>
        <li>
          <strong>A log of calls the app handled.</strong> For each blocked or silenced call, the app keeps the number, the
          time and what it did, for the last 100 calls. It is on your phone only, and you can clear it any time in the app.
        </li>
      </ul>

      <h2>2. What the app does not do</h2>
      <ul>
        <li>No account and no sign-in.</li>
        <li>No analytics, no advertising and no tracking of any kind.</li>
        <li>
          <strong>It cannot use the internet.</strong> The app does not have Android&rsquo;s internet permission, so your
          phone itself would stop it from sending anything out.
        </li>
        <li>
          It never reads the contents of your contacts, text messages, call history or location. The phone checkup only looks
          at which apps are allowed to.
        </li>
        <li>It does not listen to or record calls.</li>
      </ul>

      <h2>3. Call protection</h2>
      <p>
        If you turn on call protection, Android asks you to make Futels Shield your &ldquo;caller ID &amp; spam app&rdquo;.
        From then on, Android tells the app the number of each incoming call, only so it can compare it with your block
        list. It never sees what is said on a call. You can switch this off at any time in Android&rsquo;s settings, under
        Apps, then Default apps, then Caller ID &amp; spam.
      </p>

      <h2>4. Backups</h2>
      <p>
        The app&rsquo;s data is left out of Android&rsquo;s cloud backups and out of phone-to-phone transfers, so your block
        list does not leave your phone.
      </p>

      <h2>5. Deleting your data</h2>
      <p>
        Remove numbers or clear the log inside the app. Uninstalling the app removes everything it stored.
      </p>

      <h2>6. If this changes</h2>
      <p>
        Future versions may offer extra features, such as warnings about numbers other people have reported. If a feature
        ever needs to send or receive data, it will be optional, the app will ask first, and this page will be updated
        before it is released.
      </p>

      <h2>7. A helper, not a guarantee</h2>
      <p>
        Futels Shield looks for the common signs of scams, but it cannot catch every one, and it can sometimes be wrong. If
        you are unsure about a message or a call, check with the company through its official app or helpline.
      </p>

      <h2>8. Contact</h2>
      <p>
        Questions about this page or the app: <a href="mailto:support@futels.tech">support@futels.tech</a>.
      </p>
    </LegalPage>
  );
}

function PrivacyBn() {
  return (
    <LegalPage art="privacy"
      lang="bn"
      eyebrow="Futels Shield"
      title="Futels Shield-এর গোপনীয়তা নীতি"
      updated="১৪ নভেম্বর ২০২৬"
      intro="Futels Shield আপনার ফোনের ভেতরেই কাজ করে। আপনার মেসেজ, লিংক বা ফোন নম্বর কোথাও পাঠায় না। অ্যাপ ঠিক কী কী নিয়ে কাজ করে, এই পেজে তা খুলে বলা আছে।"
      translatedFrom="/futels-shield/privacy"
    >
      <h2>১. অ্যাপ কী কী নিয়ে কাজ করে</h2>
      <ul>
        <li>
          <strong>আপনার চেক করা মেসেজ আর লিংক।</strong> এগুলো ফোনেই চেক হয়, কোথাও জমানো বা পাঠানো হয় না। বক্স খালি করলে বা
          অ্যাপ বন্ধ করলে মুছে যায়। অন্য অ্যাপ থেকে “শেয়ার” করে পাঠানো লেখাও একইভাবে চলে।
        </li>
        <li>
          <strong>আপনার ব্লক করা নম্বর।</strong> তালিকাটা আপনার ফোনে, অ্যাপের নিজস্ব গোপন জায়গায় থাকে। শুধু অ্যাপ নিজে সেটা পড়তে
          পারে।
        </li>
        <li>
          <strong>আপনার ফোনে থাকা অ্যাপের তালিকা।</strong> ফোন চেক চালালে অ্যাপ দেখে কোন কোন অ্যাপ ইনস্টল করা আছে আর কোনটা কী করার
          অনুমতি পেয়েছে (যেমন “এসএমএস পড়তে পারে”)। আপনি যে রিপোর্ট দেখেন, সেটা বানাতেই এটা ফোনের ভেতরে করা হয়। কিছু জমানো হয় না,
          কোথাও পাঠানোও হয় না।
        </li>
        <li>
          <strong>অ্যাপ যে কলগুলো আটকেছে তার তালিকা।</strong> কেটে দেওয়া বা নীরব করা প্রতিটা কলের নম্বর, সময় আর কী করা হয়েছে, শেষ
          ১০০টা কলের জন্য রাখা হয়। এটা শুধু আপনার ফোনে থাকে, আর অ্যাপে গিয়ে যেকোনো সময় মুছে ফেলতে পারেন।
        </li>
      </ul>

      <h2>২. অ্যাপ যা করে না</h2>
      <ul>
        <li>কোনো অ্যাকাউন্ট বা সাইন-ইন লাগে না।</li>
        <li>কোনো অ্যানালিটিক্স, বিজ্ঞাপন বা ট্র্যাকিং নেই।</li>
        <li>
          <strong>অ্যাপ ইন্টারনেট ব্যবহার করতে পারে না।</strong> অ্যাপটার অ্যান্ড্রয়েডের ইন্টারনেট অনুমতিই নেই, তাই কিছু পাঠাতে চাইলেও
          আপনার ফোন নিজেই তা আটকে দেবে।
        </li>
        <li>
          আপনার কন্টাক্ট, এসএমএস, কল হিস্টরি বা লোকেশনের ভেতরের কিছু পড়ে না। ফোন চেক শুধু দেখে কোন অ্যাপ এগুলো পড়ার অনুমতি পেয়েছে।
        </li>
        <li>কল শোনে না, রেকর্ডও করে না।</li>
      </ul>

      <h2>৩. কল সুরক্ষা</h2>
      <p>
        কল সুরক্ষা চালু করলে অ্যান্ড্রয়েড আপনার কাছে জানতে চায়, Futels Shield-কে “কলার আইডি ও স্প্যাম অ্যাপ” বানাবেন কি না। তারপর
        থেকে প্রতিটা ইনকামিং কলের নম্বর অ্যাপকে জানানো হয়, শুধু আপনার ব্লক তালিকার সাথে মেলানোর জন্য। কলে কী কথা হয়, অ্যাপ তা
        কখনো দেখে না। এটা যেকোনো সময় বন্ধ করতে পারেন: ফোনের সেটিংসে Apps → Default apps → Caller ID &amp; spam।
      </p>

      <h2>৪. ব্যাকআপ</h2>
      <p>
        অ্যাপের তথ্য অ্যান্ড্রয়েডের ক্লাউড ব্যাকআপে আর এক ফোন থেকে আরেক ফোনে সরানোর কাজে ধরা হয় না। তাই আপনার ব্লক তালিকা ফোনের
        বাইরে যায় না।
      </p>

      <h2>৫. তথ্য মুছে ফেলা</h2>
      <p>অ্যাপের ভেতরে নম্বর সরিয়ে দিন বা তালিকা মুছুন। অ্যাপ আনইনস্টল করলে এটা যা কিছু জমিয়েছিল সব চলে যায়।</p>

      <h2>৬. ভবিষ্যতে বদলালে</h2>
      <p>
        পরের সংস্করণে নতুন সুবিধা আসতে পারে, যেমন অন্যদের জানানো প্রতারণার নম্বর নিয়ে সতর্কতা। কোনো সুবিধার জন্য কখনো তথ্য
        পাঠাতে বা আনতে হলে সেটা আপনার ইচ্ছাধীন হবে, অ্যাপ আগে জিজ্ঞেস করবে, আর সংস্করণটা প্রকাশের আগেই এই পেজ হালনাগাদ করা হবে।
      </p>

      <h2>৭. সহায়ক, নিশ্চয়তা নয়</h2>
      <p>
        Futels Shield প্রতারণার পরিচিত চিহ্নগুলো খোঁজে। তবে সব প্রতারণা ধরতে পারে না, আর মাঝেমধ্যে ভুলও হতে পারে। কোনো মেসেজ বা কল
        নিয়ে নিশ্চিত না হলে সংশ্লিষ্ট প্রতিষ্ঠানের অফিসিয়াল অ্যাপ বা হেল্পলাইনে যাচাই করে নিন।
      </p>

      <h2>৮. যোগাযোগ</h2>
      <p>
        এই পেজ বা অ্যাপ নিয়ে প্রশ্ন থাকলে লিখুন: <a href="mailto:support@futels.tech">support@futels.tech</a>।
      </p>
    </LegalPage>
  );
}
