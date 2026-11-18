import { LegalPage } from "@/components/legal-page";
import type { Lang } from "@/lib/i18n";

/** Refund and cancellation policy, in Bangla (/refund) or English (/en/refund). Keep both in step. */
export function RefundPage({ lang }: { lang: Lang }) {
  return lang === "bn" ? <RefundBn /> : <RefundEn />;
}

function RefundEn() {
  return (
    <LegalPage art="refund"
      lang="en"
      eyebrow="Legal"
      title="Refund and cancellation policy"
      updated="7 November 2026"
      intro="Futels does not take any payments yet: everything is free during the beta. When paid plans and projects start, these rules apply."
    >
      <h2>1. Subscriptions</h2>
      <p>This covers monthly plans such as Futels Education and paid Futels AI plans.</p>
      <ul>
        <li>
          <strong>First payment:</strong> if you&rsquo;re not happy, ask for a refund within 7 days of your first payment
          for a new subscription and we&rsquo;ll refund it in full.
        </li>
        <li>
          <strong>Cancelling:</strong> you can cancel at any time. The plan stays active until the end of the month
          you&rsquo;ve paid for, and you won&rsquo;t be charged again. Months already started aren&rsquo;t refunded.
        </li>
        <li>
          <strong>If the service fails:</strong> if a paid service is unavailable for more than 3 days in a month because
          of a problem on our side, we refund that month&rsquo;s share for the days it was down.
        </li>
        <li>Before you leave, you can export your own data.</li>
      </ul>

      <h2>2. Custom projects</h2>
      <p>
        This covers websites, apps and AI projects built for you. Each project has a written quote that lists the price,
        the milestones and the advance payment. If the quote says something different from this page, the quote applies.
      </p>
      <ul>
        <li>
          <strong>Before work starts:</strong> cancel and we refund your advance in full.
        </li>
        <li>
          <strong>After work starts:</strong> cancel at any time. We charge for the work done up to that day and refund
          the rest of what you&rsquo;ve paid.
        </li>
        <li>
          <strong>Approved work:</strong> milestones you have approved and received aren&rsquo;t refunded.
        </li>
        <li>
          <strong>If we don&rsquo;t deliver:</strong> if we fail to deliver what the quote promised, and don&rsquo;t fix it
          within the time we agree with you, we refund the part that wasn&rsquo;t delivered.
        </li>
      </ul>

      <h2>3. Costs paid to other companies</h2>
      <p>
        Some costs go to other companies for you, such as domain names, hosting, app-store fees or AI credits. Once they
        are bought we can&rsquo;t get the money back, so they aren&rsquo;t refundable. They stay in your name or are
        transferred to you.
      </p>

      <h2>4. Mistaken charges</h2>
      <p>
        If you were charged twice, or charged the wrong amount, we refund the extra amount in full as soon as we confirm
        it.
      </p>

      <h2>5. How to ask for a refund or cancel</h2>
      <p>
        Email <a href="mailto:support@futels.tech">support@futels.tech</a> from the address on your account, with your
        name, the date and amount of the payment, the transaction ID from your receipt, and the reason. We reply within 3
        working days and tell you our decision within 7 working days.
      </p>

      <h2>6. How refunds are paid</h2>
      <p>
        Payments are processed by SSLCommerz, and refunds go back the same way you paid: to your card, bKash, Nagad or
        bank account. A refund usually arrives within 7 to 10 working days after we approve it, though your bank or mobile
        wallet may take longer. Futels never holds your money and never sees your card details.
      </p>

      <h2>7. Changes</h2>
      <p>
        If we change this policy, we&rsquo;ll update the date at the top. Payments already made follow the policy that
        applied when you paid. Questions: <a href="mailto:support@futels.tech">support@futels.tech</a>.
      </p>
    </LegalPage>
  );
}

function RefundBn() {
  return (
    <LegalPage art="refund"
      lang="bn"
      eyebrow="আইনি"
      title="টাকা ফেরত ও বাতিলের নিয়ম"
      updated="৭ নভেম্বর ২০২৬"
      intro="Futels এখনো কোনো টাকা নেয় না, বেটা চলাকালে সবকিছু বিনামূল্যে। টাকা দিয়ে কেনার প্ল্যান আর প্রজেক্ট চালু হলে এই নিয়মগুলো মানা হবে।"
      translatedFrom="/refund"
    >
      <h2>১. মাসিক প্ল্যান</h2>
      <p>Futels Education বা Futels AI-এর মতো যেসব প্ল্যানে প্রতি মাসে টাকা দিতে হয়, সেগুলোর নিয়ম।</p>
      <ul>
        <li>
          <strong>প্রথমবার টাকা দেওয়ার পর:</strong> পছন্দ না হলে প্রথম পেমেন্টের ৭ দিনের মধ্যে জানান, আমরা পুরো টাকা ফেরত দেব।
        </li>
        <li>
          <strong>বাতিল করতে চাইলে:</strong> যেকোনো সময় বাতিল করতে পারেন। যে মাসের টাকা দিয়েছেন, সেই মাসের শেষ পর্যন্ত প্ল্যান
          চালু থাকবে, এরপর আর টাকা কাটা হবে না। যে মাস শুরু হয়ে গেছে, তার টাকা ফেরত হয় না।
        </li>
        <li>
          <strong>আমাদের দিক থেকে সমস্যা হলে:</strong> আমাদের কারণে কোনো মাসে সেবা ৩ দিনের বেশি বন্ধ থাকলে, যে কয়দিন বন্ধ ছিল
          সেই কয়দিনের টাকা ফেরত দেব।
        </li>
        <li>চলে যাওয়ার আগে নিজের সব তথ্য ডাউনলোড করে নিতে পারবেন।</li>
      </ul>

      <h2>২. আপনার জন্য বানানো প্রজেক্ট</h2>
      <p>
        আপনার জন্য বানানো ওয়েবসাইট, অ্যাপ বা AI প্রজেক্টের নিয়ম। প্রতিটি প্রজেক্টের একটি লিখিত কোটেশন থাকে, যেখানে দাম, কাজের
        ধাপ আর অগ্রিম টাকার কথা লেখা থাকে। কোটেশনে এই পেজের চেয়ে আলাদা কিছু লেখা থাকলে, কোটেশনের কথাই মানা হবে।
      </p>
      <ul>
        <li>
          <strong>কাজ শুরুর আগে:</strong> বাতিল করলে অগ্রিমের পুরো টাকা ফেরত পাবেন।
        </li>
        <li>
          <strong>কাজ শুরুর পরে:</strong> যেকোনো সময় বাতিল করতে পারেন। সেদিন পর্যন্ত যতটুকু কাজ হয়েছে, তার টাকা রেখে বাকি টাকা
          ফেরত দেব।
        </li>
        <li>
          <strong>যে কাজ আপনি বুঝে নিয়েছেন:</strong> যে ধাপের কাজ আপনি মেনে নিয়েছেন ও হাতে পেয়েছেন, তার টাকা ফেরত হয় না।
        </li>
        <li>
          <strong>আমরা কথামতো কাজ না দিলে:</strong> কোটেশনে যা বলা ছিল তা না দিতে পারলে, আর আপনার সাথে ঠিক করা সময়ের মধ্যে
          ঠিক করতে না পারলে, যে অংশ দিইনি তার টাকা ফেরত দেব।
        </li>
      </ul>

      <h2>৩. অন্য কোম্পানিকে দেওয়া খরচ</h2>
      <p>
        কিছু খরচ আপনার হয়ে অন্য কোম্পানিকে দিতে হয়, যেমন ডোমেইন, হোস্টিং, অ্যাপ স্টোরের ফি বা AI ক্রেডিট। একবার কেনা হলে এই
        টাকা আর ফেরত আনা যায় না, তাই এগুলোর টাকা ফেরত হয় না। এগুলো আপনার নামেই থাকে, অথবা আপনাকে বুঝিয়ে দেওয়া হয়।
      </p>

      <h2>৪. ভুল করে টাকা কাটা হলে</h2>
      <p>দুবার টাকা কাটা হলে বা ভুল পরিমাণ কাটা হলে, আমরা মিলিয়ে দেখেই বাড়তি টাকা পুরোটা ফেরত দেব।</p>

      <h2>৫. টাকা ফেরত চাইবেন বা বাতিল করবেন কীভাবে</h2>
      <p>
        আপনার অ্যাকাউন্টের ইমেইল থেকে <a href="mailto:support@futels.tech">support@futels.tech</a>-এ লিখুন। সাথে দিন আপনার
        নাম, কবে কত টাকা দিয়েছিলেন, রসিদের ট্রানজ্যাকশন আইডি, আর কেন ফেরত চান। আমরা ৩ কর্মদিবসের মধ্যে উত্তর দেব, আর ৭
        কর্মদিবসের মধ্যে সিদ্ধান্ত জানাব।
      </p>

      <h2>৬. টাকা কীভাবে ফেরত যায়</h2>
      <p>
        পেমেন্ট নেওয়া হয় SSLCommerz-এর মাধ্যমে, আর টাকা ফেরত যায় যেভাবে দিয়েছিলেন সেভাবেই: কার্ড, বিকাশ, নগদ বা ব্যাংক
        অ্যাকাউন্টে। আমরা রাজি হওয়ার পর সাধারণত ৭ থেকে ১০ কর্মদিবসের মধ্যে টাকা পৌঁছে যায়, তবে আপনার ব্যাংক বা মোবাইল
        ওয়ালেটের কারণে আরও দেরি হতে পারে। Futels কখনো আপনার টাকা নিজের কাছে রাখে না, কার্ডের তথ্যও দেখে না।
      </p>

      <h2>৭. নিয়ম বদলালে</h2>
      <p>
        এই নিয়ম বদলালে ওপরের তারিখ বদলে দেব। আগে যে টাকা দিয়েছেন, তার ক্ষেত্রে টাকা দেওয়ার সময়ের নিয়মই মানা হবে। কোনো প্রশ্ন
        থাকলে লিখুন <a href="mailto:support@futels.tech">support@futels.tech</a>-এ।
      </p>
    </LegalPage>
  );
}
