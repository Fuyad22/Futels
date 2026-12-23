import { LegalPage } from "@/components/legal-page";
import type { Lang } from "@/lib/i18n";

// Every statement here must stay true to the code. Update this page (both languages)
// when the security setup changes.

/** Trust & security, in Bangla (/trust) or English (/en/trust). */
export function TrustPage({ lang }: { lang: Lang }) {
  return lang === "bn" ? <TrustBn /> : <TrustEn />;
}

function TrustEn() {
  return (
    <LegalPage art="trust"
      lang="en"
      eyebrow="Trust"
      title="Trust & security"
      updated="23 December 2026"
      intro="Futels handles your account and, soon, payments. Here is exactly how we protect them, and what’s still in progress."
    >
      <h2>Accounts</h2>
      <ul>
        <li>
          Sign-in is run by Clerk, a company that specialises in logins. One Futels account works across futels.com and
          its apps, such as Futels Education.
        </li>
        <li>
          You can sign in with email and password, a one-time email code, Google, or your phone. Passwords are kept by
          Clerk, never by Futels, and only in hashed form.
        </li>
        <li>Two-step login with an authenticator app, plus backup codes, is available in Account and security.</li>
        <li>Clerk confirms your email address or phone number before the account is used.</li>
        <li>In Account and security you can see the devices you&rsquo;re signed in on and sign any of them out.</li>
        <li>
          Deleting your account removes it from Clerk, and any data stored with your account is deleted from our
          database at the same time.
        </li>
      </ul>

      <h2>On the web</h2>
      <ul>
        <li>Everything is served over HTTPS, with HTTP Strict Transport Security.</li>
        <li>
          Pages can&rsquo;t be embedded in other sites (clickjacking protection), browsers are told not to guess file
          types, and links don&rsquo;t leak full addresses to other sites.
        </li>
        <li>
          A Content Security Policy lets pages load scripts and connect only to futels.com and the few services we
          use (Clerk for sign-in, Formspree for the contact form), so a script planted from elsewhere won&rsquo;t run.
        </li>
        <li>
          Camera and microphone access are switched off for the whole site. Location is too, except on the Futels
          Climate page and in the ফসলবন্ধু farmer app, which can ask for your location to show the local weather.
        </li>
      </ul>

      <h2>Payments</h2>
      <ul>
        <li>
          Payments are not switched on yet. When they are, card, bKash and Nagad payments will go through SSLCommerz, a
          Bangladeshi payment gateway. Card details never touch Futels&rsquo; servers, and Futels never holds customers&rsquo; money.
        </li>
        <li>Payment notifications from the gateway will be accepted only after their signature is checked.</li>
      </ul>

      <h2>Data and providers</h2>
      <p>
        We use Vercel for hosting, Clerk for sign-in, MongoDB Atlas for the database, Resend for email and, once payments are switched on, SSLCommerz for payments.
        Futels AI&rsquo;s answers come from Google&rsquo;s and NVIDIA&rsquo;s models, so those companies receive what you type there. We
        don&rsquo;t sell data and don&rsquo;t use advertising cookies; Google Analytics counts visits. Full details are in the{" "}
        <a href="/en/privacy">privacy policy</a>.
      </p>

      <h2>Still in progress</h2>
      <p className="legal-note">
        Being clear about what isn&rsquo;t done yet is part of trust. Accounts open with the beta. Futels doesn&rsquo;t
        hold certifications such as SOC 2 or ISO 27001 yet, and doesn&rsquo;t have an independent security audit yet.
      </p>

      <h2 id="disclosure">Report a vulnerability</h2>
      <p>
        If you find a security problem, email <a href="mailto:support@futels.tech">support@futels.tech</a> with the steps to
        reproduce it. We aim to reply within three working days.
      </p>
      <ul>
        <li>Test only against your own account, and don&rsquo;t access, change or delete other people&rsquo;s data.</li>
        <li>No denial-of-service, spam or social engineering.</li>
        <li>Give us reasonable time to fix the issue before sharing it publicly.</li>
      </ul>
      <p>
        We won&rsquo;t take action against anyone who reports a problem in good faith under these rules. Our contact
        details are also in machine-readable form at <a href="/.well-known/security.txt">/.well-known/security.txt</a>.
      </p>
    </LegalPage>
  );
}

function TrustBn() {
  return (
    <LegalPage art="trust"
      lang="bn"
      eyebrow="আস্থা"
      title="আস্থা ও নিরাপত্তা"
      updated="২৩ ডিসেম্বর ২০২৬"
      intro="Futels আপনার অ্যাকাউন্ট এবং শিগগিরই পেমেন্ট সামলাবে। আমরা এগুলো ঠিক কীভাবে সুরক্ষিত রাখি, আর কী এখনো বাকি, তা এখানে লেখা আছে।"
      translatedFrom="/trust"
    >
      <h2>অ্যাকাউন্ট</h2>
      <ul>
        <li>
          সাইন-ইন চালায় Clerk, লগইনে বিশেষজ্ঞ একটি প্রতিষ্ঠান। একটি Futels অ্যাকাউন্ট দিয়েই futels.com আর এর অ্যাপগুলোতে
          (যেমন Futels Education) ঢোকা যায়।
        </li>
        <li>
          ইমেইল ও পাসওয়ার্ড, এককালীন ইমেইল কোড, Google বা ফোন দিয়ে সাইন ইন করা যায়। পাসওয়ার্ড রাখে Clerk, কখনো Futels নয়,
          আর তা-ও শুধু হ্যাশ করা অবস্থায়।
        </li>
        <li>Account and security-তে অথেনটিকেটর অ্যাপ দিয়ে ২-ধাপ লগইন আর ব্যাকআপ কোড চালু করা যায়।</li>
        <li>অ্যাকাউন্ট ব্যবহারের আগে Clerk আপনার ইমেইল ঠিকানা বা ফোন নম্বর যাচাই করে।</li>
        <li>Account and security-তে দেখা যায় কোন কোন ডিভাইসে আপনি সাইন ইন করা আছেন, আর যেকোনোটি থেকে সাইন আউট করা যায়।</li>
        <li>
          অ্যাকাউন্ট মুছে দিলে তা Clerk থেকে সরে যায়, আর আপনার অ্যাকাউন্টের সাথে রাখা সব তথ্য একই সময়ে আমাদের ডেটাবেস থেকে
          মুছে যায়।
        </li>
      </ul>

      <h2>ওয়েবে</h2>
      <ul>
        <li>সব কিছু HTTPS দিয়ে আসে, সাথে HTTP Strict Transport Security।</li>
        <li>
          আমাদের পেজ অন্য সাইটের ভেতরে বসানো যায় না (ক্লিকজ্যাকিং থেকে সুরক্ষা), ব্রাউজারকে ফাইলের ধরন আন্দাজ করতে দেওয়া হয় না,
          আর লিংক অন্য সাইটে পুরো ঠিকানা ফাঁস করে না।
        </li>
        <li>
          Content Security Policy-র কারণে পেজগুলো শুধু futels.com আর আমাদের ব্যবহার করা কয়েকটা সেবা (লগইনের জন্য Clerk, যোগাযোগ
          ফর্মের জন্য Formspree) থেকেই স্ক্রিপ্ট চালায় আর যোগাযোগ করে। তাই বাইরে থেকে বসানো কোনো স্ক্রিপ্ট চলবে না।
        </li>
        <li>
          পুরো সাইটে ক্যামেরা ও মাইক্রোফোন বন্ধ। লোকেশনও বন্ধ, শুধু Futels Climate পাতা আর ফসলবন্ধু কৃষক অ্যাপ ছাড়া। আপনার এলাকার
          আবহাওয়া দেখাতে এই দুটো আপনার লোকেশন চাইতে পারে।
        </li>
      </ul>

      <h2>পেমেন্ট</h2>
      <ul>
        <li>
          পেমেন্ট এখনো চালু হয়নি। চালু হলে কার্ড, বিকাশ ও নগদের পেমেন্ট যাবে বাংলাদেশি পেমেন্ট গেটওয়ে SSLCommerz দিয়ে।
          কার্ডের তথ্য কখনো Futels-এর সার্ভারে আসে না, আর Futels কখনো গ্রাহকের টাকা নিজের কাছে রাখে না।
        </li>
        <li>গেটওয়ে থেকে আসা পেমেন্টের বার্তা গ্রহণ করা হবে শুধু তার স্বাক্ষর যাচাইয়ের পর।</li>
      </ul>

      <h2>তথ্য ও সেবাদাতা</h2>
      <p>
        আমরা হোস্টিংয়ে Vercel, সাইন-ইনে Clerk, ডেটাবেসে MongoDB Atlas, ইমেইলে Resend, আর পেমেন্ট চালু হলে SSLCommerz ব্যবহার
        করি। Futels AI-এর উত্তর আসে Google আর NVIDIA-র মডেল থেকে, তাই সেখানে আপনার লেখা তাদের কাছে যায়। আমরা তথ্য বিক্রি করি না,
        বিজ্ঞাপনের কুকিও ব্যবহার করি না; কতজন সাইটে আসে তা গোনে Google Analytics। বিস্তারিত আছে{" "}
        <a href="/privacy">গোপনীয়তা নীতিতে</a>।
      </p>

      <h2>যা এখনো বাকি</h2>
      <p className="legal-note">
        কী এখনো হয়নি তা পরিষ্কার বলাও আস্থার অংশ। বেটা চালুর সাথে অ্যাকাউন্ট খুলবে। Futels-এর এখনো SOC 2 বা ISO 27001-এর মতো
        কোনো সনদ নেই, আর এখনো কোনো স্বাধীন নিরাপত্তা অডিট হয়নি।
      </p>

      <h2 id="disclosure">নিরাপত্তা ত্রুটি জানান</h2>
      <p>
        কোনো নিরাপত্তা সমস্যা পেলে কীভাবে তা ঘটানো যায় তার ধাপসহ <a href="mailto:support@futels.tech">support@futels.tech</a>-এ
        ইমেইল করুন। আমরা তিন কর্মদিবসের মধ্যে উত্তর দেওয়ার চেষ্টা করি।
      </p>
      <ul>
        <li>শুধু নিজের অ্যাকাউন্টে পরীক্ষা করুন; অন্যের তথ্য দেখবেন না, বদলাবেন না বা মুছবেন না।</li>
        <li>ডিনায়াল-অব-সার্ভিস, স্প্যাম বা সোশ্যাল ইঞ্জিনিয়ারিং নয়।</li>
        <li>প্রকাশ্যে জানানোর আগে সমস্যাটি ঠিক করার জন্য আমাদের যুক্তিসঙ্গত সময় দিন।</li>
      </ul>
      <p>
        এই নিয়ম মেনে সরল বিশ্বাসে কেউ সমস্যা জানালে আমরা তার বিরুদ্ধে কোনো ব্যবস্থা নেব না। আমাদের যোগাযোগের তথ্য যন্ত্রে পড়ার
        উপযোগী আকারেও আছে <a href="/.well-known/security.txt">/.well-known/security.txt</a>-এ।
      </p>
    </LegalPage>
  );
}
