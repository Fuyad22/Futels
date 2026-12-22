import { LegalPage } from "@/components/legal-page";
import { TRAINING_SHARING_LIVE } from "@/lib/ai-training";
import type { Lang } from "@/lib/i18n";

/** Terms of service, in Bangla (/terms) or English (/en/terms). */
export function TermsPage({ lang }: { lang: Lang }) {
  return lang === "bn" ? <TermsBn /> : <TermsEn />;
}

function TermsEn() {
  return (
    <LegalPage art="terms"
      lang="en"
      eyebrow="Legal"
      title="Terms of service"
      updated="23 December 2026"
      intro="The rules for using Futels. By creating an account or using the service, you agree to them."
    >
      <h2>1. Futels is in beta</h2>
      <p>
        Futels is in early development. Features can change, and there may be bugs. We&rsquo;ll tell you about
        significant changes, but please keep your own copies of anything important.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>Give accurate details, and keep your email address up to date.</li>
        <li>Keep your password private. We recommend turning on two-step login.</li>
        <li>You&rsquo;re responsible for what happens in your account.</li>
        <li>Futels AI is only for people 18 and over.</li>
        <li>
          Tell us straight away at <a href="mailto:support@futels.tech">support@futels.tech</a> if you think someone else has
          used it.
        </li>
      </ul>

      <h2>3. Acceptable use</h2>
      <p>Don&rsquo;t use Futels to:</p>
      <ul>
        <li>break the law, or share content you don&rsquo;t have the right to share;</li>
        <li>send spam, malware or misleading content, or harass anyone;</li>
        <li>try to break, overload or get around the service&rsquo;s security, or access other people&rsquo;s data.</li>
      </ul>
      <p>
        Security research is welcome when it follows our{" "}
        <a href="/en/trust#disclosure">responsible disclosure guidelines</a>.
      </p>

      <h2>4. Your content, and ours</h2>
      <p>
        What you write and upload stays yours. You let Futels store, process and show it only as needed to run the
        service.{TRAINING_SHARING_LIVE && " If you switch on “Help train Futels AI” in Futels AI’s Settings, you also let us use the messages you share there to train and test Futels’ own AI models, until you switch it off."}
      </p>
      <p>
        The Futels website, its design, text, logo, name, software and apps belong to Futels Technology and are protected
        by copyright and other laws. You may not copy, republish, sell or pass off our content, design or code as your
        own, or use the Futels name or logo in a way that suggests we are connected to you, without our written
        permission. Looking at the site, linking to it and quoting a short part with credit are fine.
      </p>

      <h2>5. Payments and subscriptions</h2>
      <p>
        Futels is free during the beta. Our software products are sold as subscriptions, paid monthly or yearly. A
        subscription covers one period (a month or a year) at a time. You can cancel at any time and keep using it until
        the end of the period you&rsquo;ve paid for. The price, the period and the date it ends or renews are shown
        before you pay. When payments are switched on, they&rsquo;re processed by SSLCommerz under its terms. Refunds
        and cancellations follow our <a href="/en/refund">refund policy</a>.
      </p>

      <h2>6. Custom work</h2>
      <p>
        Projects through Futels Developer are agreed separately in writing (a quote or contract), which covers scope,
        price and ownership for that project. An optional monthly care plan (hosting, fixes and updates) can be agreed in
        the same quote.
      </p>

      <h2>7. No guarantees during the beta</h2>
      <p>
        We work hard to keep Futels reliable and secure, but during the beta the service is provided &ldquo;as
        is&rdquo;, without guarantees of availability or fitness for a particular purpose.
      </p>

      <h2>8. Limits on liability</h2>
      <p>
        To the extent the law allows, Futels isn&rsquo;t liable for indirect or consequential losses, and our total
        liability to you is limited to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>9. Ending your use</h2>
      <p>
        You can stop using Futels at any time and ask us to delete your account. We may suspend or close accounts that
        break these terms, and we&rsquo;ll tell you why unless the law prevents it.
      </p>

      <h2>10. Changes to these terms</h2>
      <p>
        We&rsquo;ll post updates here and change the date at the top. For important changes we&rsquo;ll email account
        holders before they take effect.
      </p>

      <h2>11. Contact</h2>
      <p>
        Questions about these terms: <a href="mailto:support@futels.tech">support@futels.tech</a>.
      </p>
    </LegalPage>
  );
}

function TermsBn() {
  return (
    <LegalPage art="terms"
      lang="bn"
      eyebrow="আইনি"
      title="ব্যবহারের শর্ত"
      updated="২৩ ডিসেম্বর ২০২৬"
      intro="Futels ব্যবহারের নিয়ম। অ্যাকাউন্ট খুললে বা সেবা ব্যবহার করলে আপনি এগুলোতে সম্মত হন।"
      translatedFrom="/terms"
    >
      <h2>১. Futels বেটা পর্যায়ে আছে</h2>
      <p>
        Futels এখন প্রাথমিক উন্নয়ন পর্যায়ে। ফিচার বদলাতে পারে, ত্রুটিও থাকতে পারে। বড় পরিবর্তন হলে আমরা জানাব, তবে
        গুরুত্বপূর্ণ সবকিছুর নিজের কপি রেখে দিন।
      </p>

      <h2>২. আপনার অ্যাকাউন্ট</h2>
      <ul>
        <li>সঠিক তথ্য দিন, আর ইমেইল ঠিকানা হালনাগাদ রাখুন।</li>
        <li>পাসওয়ার্ড গোপন রাখুন। আমরা ২-ধাপ লগইন চালু করার পরামর্শ দিই।</li>
        <li>আপনার অ্যাকাউন্টে যা ঘটে তার দায় আপনার।</li>
        <li>Futels AI শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।</li>
        <li>
          অন্য কেউ আপনার অ্যাকাউন্ট ব্যবহার করেছে মনে হলে সাথে সাথে <a href="mailto:support@futels.tech">support@futels.tech</a>-এ
          জানান।
        </li>
      </ul>

      <h2>৩. যেভাবে ব্যবহার করবেন</h2>
      <p>Futels দিয়ে যা করবেন না:</p>
      <ul>
        <li>আইন ভাঙা, বা এমন কিছু শেয়ার করা যা শেয়ার করার অধিকার আপনার নেই;</li>
        <li>স্প্যাম, ম্যালওয়্যার বা বিভ্রান্তিকর কিছু পাঠানো, বা কাউকে হয়রানি করা;</li>
        <li>সেবা ভাঙার, অতিরিক্ত চাপ দেওয়ার বা নিরাপত্তা এড়ানোর চেষ্টা, বা অন্যের তথ্যে ঢোকা।</li>
      </ul>
      <p>
        আমাদের <a href="/trust#disclosure">দায়িত্বশীল প্রকাশের নির্দেশিকা</a> মেনে নিরাপত্তা গবেষণাকে আমরা স্বাগত জানাই।
      </p>

      <h2>৪. আপনার কনটেন্ট আর আমাদের কনটেন্ট</h2>
      <p>
        আপনি যা লেখেন ও আপলোড করেন তা আপনারই থাকে। সেবা চালানোর জন্য যতটুকু দরকার, শুধু ততটুকুই Futels তা রাখতে, প্রক্রিয়া
        করতে ও দেখাতে পারবে।{TRAINING_SHARING_LIVE && " Futels AI-এর Settings-এ “Futels AI-কে শেখান” চালু করলে, সেখানে শেয়ার করা মেসেজ দিয়ে Futels-এর নিজের AI মডেল শেখানো আর পরীক্ষা করার অনুমতিও দেন। আপনি বন্ধ করলেই সেই অনুমতি শেষ।"}
      </p>
      <p>
        Futels-এর ওয়েবসাইট, এর ডিজাইন, লেখা, লোগো, নাম, সফটওয়্যার আর অ্যাপ Futels Technology-র নিজস্ব, আর কপিরাইট ও অন্যান্য
        আইনে সুরক্ষিত। আমাদের লিখিত অনুমতি ছাড়া আমাদের কনটেন্ট, ডিজাইন বা কোড কপি করা, আবার প্রকাশ করা, বিক্রি করা বা নিজের বলে
        চালানো যাবে না। Futels-এর নাম বা লোগো এমনভাবেও ব্যবহার করা যাবে না, যাতে মনে হয় আমাদের সাথে আপনার সম্পর্ক আছে।
        সাইট দেখা, লিংক দেওয়া আর কৃতিত্ব দিয়ে ছোট একটা অংশ উদ্ধৃত করা ঠিক আছে।
      </p>

      <h2>৫. পেমেন্ট ও সাবস্ক্রিপশন</h2>
      <p>
        বেটা চলাকালে Futels বিনামূল্যে। আমাদের সফটওয়্যারের টাকার প্ল্যান হবে সাবস্ক্রিপশন, মাসিক বা বার্ষিক। এক সাবস্ক্রিপশন
        একবারে এক মেয়াদের জন্য, অর্থাৎ এক মাস বা এক বছর। যেকোনো সময় বাতিল করতে পারবেন, আর যে মেয়াদের টাকা দিয়েছেন তার শেষ
        পর্যন্ত ব্যবহার করতে পারবেন। পেমেন্টের আগে দাম, মেয়াদ আর মেয়াদ শেষের তারিখ দেখানো হবে। পেমেন্ট চালু হলে তা
        SSLCommerz তাদের শর্ত অনুযায়ী প্রক্রিয়া করবে। টাকা ফেরত ও বাতিলের নিয়ম লেখা আছে <a href="/refund">এখানে</a>।
      </p>

      <h2>৬. কাস্টম কাজ</h2>
      <p>
        Futels Developer-এর প্রজেক্টের শর্ত আলাদাভাবে লিখিতভাবে (কোটেশন বা চুক্তি) ঠিক হয়, যেখানে সেই প্রজেক্টের কাজের পরিধি,
        দাম ও মালিকানা লেখা থাকে। একই কোটেশনে চাইলে মাসিক কেয়ার প্ল্যানও (হোস্টিং, সমস্যা ঠিক করা আর আপডেট) ঠিক করা যায়।
      </p>

      <h2>৭. বেটা চলাকালে কোনো নিশ্চয়তা নেই</h2>
      <p>
        Futels নির্ভরযোগ্য ও নিরাপদ রাখতে আমরা যথেষ্ট চেষ্টা করি, তবে বেটা চলাকালে সেবাটি &ldquo;যেমন আছে&rdquo; তেমনভাবে
        দেওয়া হয়, সবসময় চালু থাকা বা নির্দিষ্ট কোনো কাজের উপযোগী হওয়ার নিশ্চয়তা ছাড়া।
      </p>

      <h2>৮. দায়ের সীমা</h2>
      <p>
        আইন যতটুকু অনুমতি দেয়, পরোক্ষ বা পরিণামগত ক্ষতির জন্য Futels দায়ী নয়, আর আপনার প্রতি আমাদের মোট দায় দাবির আগের ১২
        মাসে আপনি আমাদের যত টাকা দিয়েছেন তার মধ্যে সীমিত।
      </p>

      <h2>৯. ব্যবহার বন্ধ করা</h2>
      <p>
        যেকোনো সময় Futels ব্যবহার বন্ধ করে অ্যাকাউন্ট মুছে দিতে বলতে পারেন। এই শর্ত ভাঙলে আমরা অ্যাকাউন্ট স্থগিত বা বন্ধ করতে
        পারি, আর আইনে বাধা না থাকলে কারণ জানাব।
      </p>

      <h2>১০. শর্তাবলির পরিবর্তন</h2>
      <p>
        পরিবর্তন হলে এখানে প্রকাশ করব এবং ওপরের তারিখ বদলাব। গুরুত্বপূর্ণ পরিবর্তন কার্যকর হওয়ার আগে অ্যাকাউন্টধারীদের ইমেইলে
        জানাব।
      </p>

      <h2>১১. যোগাযোগ</h2>
      <p>
        এই শর্তাবলি নিয়ে প্রশ্ন: <a href="mailto:support@futels.tech">support@futels.tech</a>।
      </p>
    </LegalPage>
  );
}
