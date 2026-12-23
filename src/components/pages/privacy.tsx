import { LegalPage } from "@/components/legal-page";
import { TRAINING_SHARING_LIVE } from "@/lib/ai-training";
import type { Lang } from "@/lib/i18n";

/** Privacy policy, in Bangla (/privacy) or English (/en/privacy). */
export function PrivacyPage({ lang }: { lang: Lang }) {
  return lang === "bn" ? <PrivacyBn /> : <PrivacyEn />;
}

function PrivacyEn() {
  return (
    <LegalPage art="privacy"
      lang="en"
      eyebrow="Legal"
      title="Privacy policy"
      updated="23 December 2026"
      intro="What Futels collects, why we collect it, and what you can ask us to do with it. In plain English."
    >
      <h2>Who we are</h2>
      <p>
        Futels, also known as Futels Technology, is a software company in Bangladesh. In this policy, &ldquo;Futels&rdquo;, &ldquo;we&rdquo; and &ldquo;us&rdquo; mean
        the team behind the Futels website and apps. Questions about your data go to{" "}
        <a href="mailto:support@futels.tech">support@futels.tech</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Early-access list.</strong> Your email address and the date you joined.
        </li>
        <li>
          <strong>News email list.</strong> Your email address, the language you chose, and the dates you subscribed and
          confirmed (or unsubscribed).
        </li>
        <li>
          <strong>Your account.</strong> Your name and the email address or phone number you sign in with, plus your
          password (hashed) and two-step login settings if you use them. These are held by Clerk, our sign-in provider;
          Futels never sees your password. If you sign in with Google, Clerk receives your name, email and profile picture
          from Google.
        </li>
        <li>
          <strong>What you send us.</strong> Messages and project inquiries you email or submit to us, including your
          name, email address and what you tell us about your project.
        </li>
        <li>
          <strong>Payments, once switched on.</strong> Payments are handled by SSLCommerz, a Bangladeshi payment
          gateway. Card and mobile-banking details go straight to the gateway; Futels never sees or stores them.
        </li>
        <li>
          <strong>Technical data.</strong> Your IP address is used briefly, for an hour at most, to block abuse such as
          repeated login attempts or too many Futels AI requests. It isn&rsquo;t saved with your account or in our
          database. Our hosting provider keeps standard request logs.
        </li>
      </ul>

      <h2 id="futels-ai">Futels AI</h2>
      <p>
        <a href="/futels-ai">Futels AI</a> is for people 18 and over. To answer you, our server sends what you type, and
        the earlier messages in the same chat, to the company that runs the AI model: <strong>Google</strong> (Gemini),
        or <strong>NVIDIA</strong> (Nemotron), which we reach through a service called OpenRouter. If you pick a model
        and a different one has to answer, the page tells you. On Auto, Futels AI picks for you. If one company is busy,
        your message goes to the other one, so both can receive it.
      </p>
      <p>
        These companies are outside Bangladesh and have their own rules. They may keep your message for a while, their
        staff may read it, and they may use it to improve their own services. So please don&rsquo;t type passwords, bank
        or ID numbers, health details, or anyone else&rsquo;s private information.
      </p>
      <p>
        We don&rsquo;t save your messages or the answers on our servers{TRAINING_SHARING_LIVE && ", unless you choose to share your messages (below)"}. Your
        chat history is saved only in your browser, and you can delete it there in Settings. To share the free service
        fairly, we count how many requests your account makes in a day and your IP address makes in an hour. Upstash
        holds those counts, without what you typed.
      </p>
      {TRAINING_SHARING_LIVE && (
        <>
          <p>
            <strong>Help train Futels AI, only if you say yes.</strong> We&rsquo;re building our own AI model. In Futels
            AI&rsquo;s Settings you can choose to share the messages you write in Chat, to train and test it. It&rsquo;s
            off until you read the text there and say yes, and Futels AI works the same either way. While it&rsquo;s on,
            we keep the messages you write in Chat and when you sent them, not the AI&rsquo;s answers. Phone numbers,
            emails, links and long numbers are removed automatically, messages that look private aren&rsquo;t kept, and
            what we keep is filed under a code, not your name or email. The check can miss things, and an AI can
            sometimes repeat words it learned from, so please don&rsquo;t write anything private while it&rsquo;s on.
          </p>
          <p>
            Someone at Futels reads the messages and takes out names before any training. They are stored with MongoDB
            Atlas, and training runs on rented computers, such as Google&rsquo;s. Both can be outside Bangladesh. When you
            switch sharing off, or delete your account, we delete everything you shared from our database at once, and
            from our training files before we train again. A model can&rsquo;t unlearn what it has already learned, but
            your messages won&rsquo;t be used again.
          </p>
        </>
      )}

      <h2>The ফসলবন্ধু farmer app</h2>
      <p>
        For the weather, the app asks for your location the first time you open it, in your phone&rsquo;s or
        browser&rsquo;s own permission window. If you allow it, the app sends your location rounded to about 100 m to our
        server, which replies with the name of your union, paurashava or city-corporation ward, and sends it rounded to
        about 1 km to Open-Meteo for the forecast. While the app is open it does this again when needed, so that the
        weather follows you; while it is closed it sends nothing. Our server doesn&rsquo;t store or log your location.
        Only the place name and the 1 km location are saved, on your phone or in your browser, and they aren&rsquo;t used
        for anything else. If you say no, you choose your union or district from the list and the app doesn&rsquo;t ask
        again by itself. You can choose a place from the list at any time, and the price notebook stays on your
        device too. Area boundaries come from the Bangladesh Bureau of Statistics via geoBoundaries
        (CC BY 3.0 IGO). The photo check runs inside your browser: leaf photos are checked on your
        phone and are never uploaded to us or anyone else.
      </p>

      <h2 id="climate-location">Futels Climate and your location</h2>
      <p>
        Futels Climate can show the weather of the union you are in. If you allow location, on the website or in the
        Android app, it is rounded to about 100 m and sent to our server, which replies with the name of your union,
        paurashava or city area. Our server doesn&rsquo;t store or log your location. The place&rsquo;s name and the
        rounded location stay in your browser or on your phone. To show the forecast, the page or the app then asks our
        server for that place, so our hosting provider&rsquo;s standard request logs show which place was asked for. The
        forecasts come from MET Norway, which gets only the place&rsquo;s position from our server, never anything about
        you.
      </p>
      <p>
        The website checks your location only while the page is open. The Android app does so while it is open, and when
        you tap the round arrow on its widget. If you also choose &ldquo;Allow all the time&rdquo;, the widget checks
        every few minutes while the app is closed too, for the same purpose only. You can say no and choose a place from
        the list instead, and you can take the permission back at any time in the settings of your browser or phone.
      </p>

      <h2>Futels Climate notifications</h2>
      <p>
        If you turn on warning notifications on the Futels Climate page, we keep your browser&rsquo;s push address and
        its keys (made by your browser&rsquo;s push service, such as Google&rsquo;s or Mozilla&rsquo;s), the district you
        chose, your language and which warnings we&rsquo;ve already sent. Nothing else: no name, email, phone number or
        location. We use them only to send that district&rsquo;s weather warnings. Turning notifications off, or
        blocking them in your browser, deletes them.
      </p>

      <h2 id="chrome-extension">Futels Shield for Chrome</h2>
      <p>
        The Futels Shield extension checks the address of the page you have open and any message or link you paste into
        it. That check runs entirely inside your browser: the text, the page address and the result are never sent to us
        or anyone else. To show the weather, it downloads the same public forecast that anyone sees on futels.com, for
        the union or district you choose. It uses your location only after you turn on &ldquo;Use my location&rdquo;: it
        is then rounded to about 100 m and sent to our server to find your union, and our server doesn&rsquo;t store or
        log it. Your place and your language stay in your browser. The extension has no account, no analytics and no ads,
        and it doesn&rsquo;t read the pages you visit.
      </p>

      <h2 id="api">Futels API and the AI connector</h2>
      <p>
        For a paid API key we keep the name and email address it was made for, its plan, and how many calls it used each
        day (for 400 days). If you connect an AI app such as ChatGPT or Claude with &ldquo;Sign in with Futels&rdquo;, we
        keep which app you allowed, which key it uses and your account&rsquo;s ID, so the app can keep working; the app
        never sees your email or your key. What you send to the API is used to answer that call and isn&rsquo;t stored,
        except website security checks, which are kept for five minutes so a repeat check is quick.
      </p>

      <h2>Cookies</h2>
      <p>We use the cookies the service needs to work, and Google Analytics cookies to count visits and see which pages are used (through Google Tag Manager). No advertising cookies. You can block Google Analytics with your browser&rsquo;s settings or Google&rsquo;s opt-out add-on, and the site still works.</p>
      <div className="legal-table" role="table" aria-label="Cookies">
        <div role="row" className="legal-row legal-head">
          <span role="columnheader">Cookie</span>
          <span role="columnheader">What it does</span>
          <span role="columnheader">How long</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__session</span>
          <span role="cell">Proves to our servers that you&rsquo;re logged in (set by Clerk)</span>
          <span role="cell">A short time, renewed while you&rsquo;re logged in</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__client_uat</span>
          <span role="cell">Tells the site when you last logged in or out (set by Clerk)</span>
          <span role="cell">Until you log out</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__client</span>
          <span role="cell">Keeps you logged in, on Clerk&rsquo;s sign-in address for Futels</span>
          <span role="cell">Until you log out</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">_ga, _ga_*</span>
          <span role="cell">Counts visits without telling us who you are (set by Google Analytics)</span>
          <span role="cell">Up to 2 years</span>
        </div>
      </div>

      <h2>How we use your data</h2>
      <ul>
        <li>To run Futels: your account and the products you use.</li>
        <li>
          To send messages you need: sign-in codes and security alerts (sent by Clerk), and replies to your
          messages.
        </li>
        <li>To keep accounts safe and stop abuse.</li>
        <li>If you joined the early-access list, to tell you when the beta opens.</li>
        <li>If you subscribed to news by email, to send you Futels news. We only email addresses that confirmed.</li>
        {TRAINING_SHARING_LIVE && <li>If you switched on &ldquo;Help train Futels AI&rdquo;, to train and test Futels&rsquo; own AI models.</li>}
      </ul>
      <p>
        We don&rsquo;t sell your data, and we don&rsquo;t use it for advertising. We don&rsquo;t use what you type in Futels
        AI to train our own AI{TRAINING_SHARING_LIVE ? " unless you say yes to that in its Settings" : ""}.
      </p>

      <h2>Who processes it for us</h2>
      <p>We use a small number of providers, each for its own job:</p>
      <ul>
        <li><strong>Vercel</strong>: hosts the website and app.</li>
        <li><strong>Google Analytics</strong> (through Google Tag Manager): visit counts and which pages are used.</li>
        <li><strong>Clerk</strong>: runs sign-in and stores your account.</li>
        <li><strong>MongoDB Atlas</strong>: stores your requests, messages from the contact form, the early-access list, the news email list{TRAINING_SHARING_LIVE ? ", the Futels AI messages people choose to share" : ""} and Futels Climate&rsquo;s notification addresses.</li>
        <li><strong>Google</strong> (Gemini) and <strong>NVIDIA</strong> (through <strong>OpenRouter</strong>): run the AI models that answer in Futels AI, so they receive what you type there. They may also use it to improve their own services.</li>
        <li><strong>Upstash</strong>: counts Futels AI requests, for the free limits.</li>
        <li><strong>Resend</strong>: delivers our notification and news emails.</li>
        <li><strong>SSLCommerz</strong>: processes payments, once payments are switched on.</li>
        <li><strong>Open-Meteo</strong>: weather forecasts for the ফসলবন্ধু farmer app (receives only a rounded location).</li>
        <li><strong>Browser push services</strong> (Google, Mozilla, Microsoft or Apple, depending on your browser): deliver Futels Climate&rsquo;s notifications, if you turn them on.</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account data: until you delete your account (Account and security) or ask us to.</li>
        <li>Early-access emails: until you ask to be removed.</li>
        <li>News email list: until you unsubscribe (every email has a one-click link). We then keep only a note that you unsubscribed, so we don&rsquo;t email you again.</li>
        <li>Messages and project inquiries: until you ask us to delete them.</li>
        <li>Futels AI: we don&rsquo;t keep what you type or the answers{TRAINING_SHARING_LIVE && ", apart from messages you share"}. Request counts are deleted within a day. Google, NVIDIA and OpenRouter follow their own keeping times.</li>
        {TRAINING_SHARING_LIVE && (
          <>
            <li>Messages you share to help train Futels AI: 12 months, or until you switch sharing off or delete your account, whichever comes first.</li>
            <li>The record that you said yes to sharing (your account&rsquo;s ID, the date and time, and the text you agreed to): until 5 years after you switch it off, even if you delete your account, because the law says we must be able to show it.</li>
          </>
        )}
      </ul>

      <h2>Your choices</h2>
      <p>
        You can change your name, email, phone and password, and delete your account with everything you&rsquo;ve
        sent, yourself in Account and security. You can also ask for a copy of your data, ask who we&rsquo;ve shared it
        with, or ask us to correct or delete it. Email{" "}
        <a href="mailto:support@futels.tech">support@futels.tech</a> from the address on your account and we&rsquo;ll reply
        within 30 days. You can turn on two-step login any time in Account and security.
      </p>
      <p>
        If you&rsquo;re not happy with our answer, you can complain to Bangladesh&rsquo;s National Data Management
        Authority (<span lang="bn">জাতীয় উপাত্ত ব্যবস্থাপনা কর্তৃপক্ষ</span>).
      </p>

      <h2>Security</h2>
      <p>
        How we protect your account and your data is described on our{" "}
        <a href="/en/trust">Trust &amp; security</a> page.
      </p>

      <h2>Children</h2>
      <p>Futels is a tool for businesses and isn&rsquo;t meant for children. Futels AI is only for people 18 and over.</p>

      <h2>Changes to this policy</h2>
      <p>
        If we change this policy we&rsquo;ll update the date at the top. For important changes, we&rsquo;ll also email
        account holders before they take effect.
      </p>
    </LegalPage>
  );
}

function PrivacyBn() {
  return (
    <LegalPage art="privacy"
      lang="bn"
      eyebrow="আইনি"
      title="গোপনীয়তা নীতি"
      updated="২৩ ডিসেম্বর ২০২৬"
      intro="Futels কী তথ্য নেয়, কেন নেয়, আর সেই তথ্য নিয়ে আপনি আমাদের কী করতে বলতে পারেন। সহজ ভাষায়।"
      translatedFrom="/privacy"
    >
      <h2>আমরা কারা</h2>
      <p>
        Futels, যা Futels Technology নামেও পরিচিত, বাংলাদেশের একটি সফটওয়্যার কোম্পানি। এই নীতিতে &ldquo;Futels&rdquo;,
        &ldquo;আমরা&rdquo; ও &ldquo;আমাদের&rdquo; বলতে Futels ওয়েবসাইট ও অ্যাপের পেছনের টিমকে বোঝায়। আপনার তথ্য নিয়ে প্রশ্ন
        থাকলে লিখুন <a href="mailto:support@futels.tech">support@futels.tech</a>-এ।
      </p>

      <h2>আমরা কী তথ্য নিই</h2>
      <ul>
        <li>
          <strong>আর্লি অ্যাক্সেস তালিকা।</strong> আপনার ইমেইল ঠিকানা আর যোগ দেওয়ার তারিখ।
        </li>
        <li>
          <strong>নিউজ ইমেইল তালিকা।</strong> আপনার ইমেইল ঠিকানা, বেছে নেওয়া ভাষা, আর সাবস্ক্রাইব ও নিশ্চিত করার (বা আনসাবস্ক্রাইব করার) তারিখ।
        </li>
        <li>
          <strong>আপনার অ্যাকাউন্ট।</strong> আপনার নাম, সাইন ইনের ইমেইল বা ফোন নম্বর, পাসওয়ার্ড (হ্যাশ করা) আর ব্যবহার করলে
          ২-ধাপ লগইনের সেটিং। এগুলো রাখে আমাদের সাইন-ইন সেবাদাতা Clerk; Futels কখনো আপনার পাসওয়ার্ড দেখে না। Google দিয়ে সাইন
          ইন করলে Clerk Google থেকে আপনার নাম, ইমেইল ও প্রোফাইল ছবি পায়।
        </li>
        <li>
          <strong>আপনি যা পাঠান।</strong> আমাদের ইমেইল করা বা ফর্মে পাঠানো বার্তা ও প্রজেক্টের অনুরোধ, যার মধ্যে আপনার নাম, ইমেইল
          ঠিকানা আর প্রজেক্ট নিয়ে আপনি যা জানান।
        </li>
        <li>
          <strong>পেমেন্ট, চালু হলে।</strong> পেমেন্ট সামলায় বাংলাদেশি পেমেন্ট গেটওয়ে SSLCommerz। কার্ড ও মোবাইল ব্যাংকিংয়ের
          তথ্য সরাসরি গেটওয়েতে যায়; Futels কখনো তা দেখে না বা রাখে না।
        </li>
        <li>
          <strong>প্রযুক্তিগত তথ্য।</strong> বারবার লগইনের চেষ্টা বা Futels AI-তে অতিরিক্ত অনুরোধের মতো অপব্যবহার ঠেকাতে আপনার
          IP ঠিকানা ব্যবহার হয় অল্প সময়ের জন্য, সর্বোচ্চ এক ঘণ্টা। এটা আপনার অ্যাকাউন্টের সাথে বা আমাদের ডেটাবেসে রাখা হয় না।
          আমাদের হোস্টিং সেবাদাতা সাধারণ রিকোয়েস্ট লগ রাখে।
        </li>
      </ul>

      <h2 id="futels-ai">Futels AI</h2>
      <p>
        <a href="/futels-ai">Futels AI</a> ১৮ বছর বা তার বেশি বয়সীদের জন্য। উত্তর দিতে আমাদের সার্ভার আপনার লেখা, আর ওই চ্যাটের
        আগের মেসেজগুলো, পাঠায় AI মডেলের কোম্পানির কাছে। সেটা <strong>Google</strong> (Gemini), অথবা <strong>NVIDIA</strong>{" "}
        (Nemotron)। NVIDIA-র কাছে আপনার লেখা পৌঁছায় OpenRouter নামের একটা সেবার মাধ্যমে। আপনি একটা মডেল বেছে নিলেন, কিন্তু উত্তর দিল
        অন্যটা, এমন হলে পেজেই জানিয়ে দেওয়া হয়। Auto রাখলে মডেল বেছে নেয় Futels AI। একটা কোম্পানি ব্যস্ত থাকলে আপনার মেসেজ
        অন্যটার কাছে যায়, তাই দুই জায়গাতেই পৌঁছাতে পারে।
      </p>
      <p>
        এই কোম্পানিগুলো বাংলাদেশের বাইরের, আর চলে নিজেদের নিয়মে। তারা আপনার মেসেজ কিছুদিন রেখে দিতে পারে, তাদের কর্মীরা পড়তে
        পারে, নিজেদের সেবা ভালো করতেও কাজে লাগাতে পারে। তাই পাসওয়ার্ড, ব্যাংক বা আইডির নম্বর, স্বাস্থ্যের কথা বা অন্য কারও
        ব্যক্তিগত তথ্য লিখবেন না।
      </p>
      <p>
        {TRAINING_SHARING_LIVE && "নিজে শেয়ার না করলে (নিচে দেখুন) "}আপনার মেসেজ বা AI-এর উত্তর আমরা আমাদের সার্ভারে জমা রাখি না। চ্যাটের
        ইতিহাস থাকে শুধু আপনার ব্রাউজারে, সেখানেই Settings থেকে মুছে ফেলতে পারেন। ফ্রি সেবাটা যেন সবাই পায়, সেজন্য আমরা গুনি দিনে আপনার
        অ্যাকাউন্ট থেকে আর ঘণ্টায় আপনার IP ঠিকানা থেকে কতগুলো অনুরোধ এলো। এই হিসাব থাকে Upstash-এ, আপনার লেখা সেখানে যায় না।
      </p>
      {TRAINING_SHARING_LIVE && (
        <>
          <p>
            <strong>Futels AI-কে শেখানো, শুধু আপনি হ্যাঁ বললে।</strong> আমরা নিজেদের একটা AI মডেল বানাচ্ছি। চাইলে Futels AI-এর
            Settings থেকে চ্যাটে আপনার লেখা মেসেজ শেয়ার করতে পারেন, সেগুলো দিয়ে মডেলটা শেখানো আর পরীক্ষা করা হবে। ওখানকার লেখা পড়ে
            হ্যাঁ না বলা পর্যন্ত এটা বন্ধ থাকে। না বললেও Futels AI একইভাবে চলে। চালু থাকলে আমরা রাখি চ্যাটে আপনার লেখা মেসেজ আর
            পাঠানোর সময়, AI-এর উত্তর না। ফোন নম্বর, ইমেইল, লিংক আর লম্বা নম্বর নিজে থেকেই মুছে যায়, ব্যক্তিগত মনে হওয়া মেসেজ রাখাই হয়
            না, আর যা রাখি তা থাকে একটা কোড দিয়ে, আপনার নাম বা ইমেইল দিয়ে না। তবে এই যাচাই সবকিছু ধরতে পারে না, আর AI যে লেখা থেকে
            শেখে, কখনো কখনো তার কিছু কথা হুবহু বলে ফেলতে পারে। তাই এটা চালু থাকলে ব্যক্তিগত কিছু লিখবেন না।
          </p>
          <p>
            শেখানোর আগে Futels-এর কেউ একজন মেসেজগুলো পড়ে নাম বাদ দেন। মেসেজ জমা থাকে MongoDB Atlas-এ, আর শেখানোর কাজ চলে ভাড়া
            করা কম্পিউটারে, যেমন Google-এর। দুটোই বাংলাদেশের বাইরে হতে পারে। আপনি শেয়ার বন্ধ করলে বা অ্যাকাউন্ট মুছলে শেয়ার করা
            সবকিছু সাথে সাথে আমাদের ডেটাবেস থেকে মুছে যায়, আর শেখানোর ফাইল থেকে মুছে দিই আবার শেখানোর আগে। মডেল যা শিখে ফেলেছে তা
            ভোলানো যায় না, তবে আপনার মেসেজ আর ব্যবহার করা হবে না।
          </p>
        </>
      )}

      <h2>ফসলবন্ধু কৃষক অ্যাপ</h2>
      <p>
        আবহাওয়ার জন্য অ্যাপটি প্রথমবার খোলার সময় আপনার ফোন বা ব্রাউজারের নিজের অনুমতির জানালায় লোকেশন চায়। অনুমতি দিলে অ্যাপটি
        প্রায় ১০০ মিটার পর্যন্ত গোল করা অবস্থান আমাদের সার্ভারে পাঠায়, যা আপনার ইউনিয়ন, পৌরসভা বা সিটি কর্পোরেশন ওয়ার্ডের নাম
        ফেরত দেয়, আর পূর্বাভাসের জন্য প্রায় ১ কিলোমিটার পর্যন্ত গোল করা অবস্থান Open-Meteo-তে পাঠায়। অ্যাপ খোলা থাকলে দরকারমতো এটা
        আবার করে, যাতে আপনি যেখানে যান সেখানকার আবহাওয়া দেখায়। অ্যাপ বন্ধ থাকলে কিছুই পাঠায় না। আমাদের সার্ভার আপনার অবস্থান
        সংরক্ষণ বা লগ করে না। শুধু জায়গার নাম আর ১ কিলোমিটারের অবস্থান আপনার ফোনে বা ব্রাউজারে সংরক্ষিত থাকে, অন্য কোনো কাজে ব্যবহার
        হয় না। অনুমতি না দিলে তালিকা থেকে নিজের ইউনিয়ন বা জেলা বেছে নেবেন, অ্যাপ নিজে থেকে আর লোকেশন চাইবে না। যেকোনো সময় তালিকা
        থেকে জায়গা বেছে নিতে পারেন, আর দামের খাতাও আপনার ডিভাইসেই থাকে। এলাকার সীমানা নেওয়া হয়েছে বাংলাদেশ পরিসংখ্যান ব্যুরো থেকে, geoBoundaries-এর মাধ্যমে
        (CC BY 3.0 IGO)। ছবি যাচাই আপনার ব্রাউজারের ভেতরেই চলে: পাতার ছবি আপনার ফোনেই যাচাই হয়, আমাদের বা অন্য কারো কাছে কখনো
        আপলোড হয় না।
      </p>

      <h2 id="climate-location">Futels Climate আর আপনার লোকেশন</h2>
      <p>
        আপনি যে ইউনিয়নে আছেন, Futels Climate সেখানকার আবহাওয়া দেখাতে পারে। ওয়েবসাইটে বা অ্যান্ড্রয়েড অ্যাপে লোকেশনের অনুমতি দিলে
        তা প্রায় ১০০ মিটারে গোল করে আমাদের সার্ভারে পাঠানো হয়, আর সার্ভার জানিয়ে দেয় সেটা কোন ইউনিয়ন, পৌরসভা বা শহরের এলাকা।
        আমাদের সার্ভার আপনার লোকেশন রেখে দেয় না, লগেও লেখে না। জায়গাটার নাম আর গোল করা লোকেশন থাকে আপনার ব্রাউজারে বা ফোনে।
        পূর্বাভাস দেখাতে পাতা বা অ্যাপটা এরপর আমাদের সার্ভারের কাছে ওই জায়গার আবহাওয়া চায়, তাই আমাদের হোস্টিং সেবাদাতার সাধারণ
        রিকোয়েস্ট লগে দেখা যায় কোন জায়গার আবহাওয়া চাওয়া হয়েছে। পূর্বাভাস আসে MET Norway থেকে; তারা আমাদের সার্ভার থেকে শুধু জায়গাটার
        অবস্থান পায়, আপনার সম্পর্কে কিছুই না।
      </p>
      <p>
        ওয়েবসাইট আপনার লোকেশন দেখে শুধু পাতাটা খোলা থাকলে। অ্যান্ড্রয়েড অ্যাপ দেখে অ্যাপ খোলা থাকলে, আর উইজেটের গোল তীরে চাপ দিলে।
        আপনি “Allow all the time” বেছে নিলে অ্যাপ বন্ধ থাকলেও উইজেট কয়েক মিনিট পর পর লোকেশন দেখে, শুধু এই একই কাজে। অনুমতি না দিয়ে
        তালিকা থেকেও জায়গা বেছে নিতে পারেন, আর ব্রাউজার বা ফোনের সেটিংস থেকে যেকোনো সময় অনুমতি তুলে নিতে পারেন।
      </p>

      <h2>Futels Climate নোটিফিকেশন</h2>
      <p>
        Futels Climate পাতায় সতর্কতা নোটিফিকেশন চালু করলে আমরা রাখি আপনার ব্রাউজারের পুশ ঠিকানা ও তার চাবি (এগুলো বানায় আপনার
        ব্রাউজারের পুশ সেবা, যেমন Google বা Mozilla), আপনার বেছে নেওয়া জেলা, ভাষা, আর কোন সতর্কতা আগে পাঠানো হয়েছে। এর বাইরে
        কিছু না: নাম, ইমেইল, ফোন নম্বর বা অবস্থান নয়। এগুলো শুধু ওই জেলার আবহাওয়ার সতর্কতা পাঠাতে ব্যবহার হয়। নোটিফিকেশন বন্ধ করলে
        বা ব্রাউজারে আটকে দিলে এগুলো মুছে যায়।
      </p>

      <h2 id="chrome-extension">Chrome-এর জন্য Futels Shield</h2>
      <p>
        Futels Shield এক্সটেনশন আপনার খোলা পাতার ঠিকানা আর আপনি যে মেসেজ বা লিংক পেস্ট করেন সেটা যাচাই করে। এই যাচাই পুরোটা আপনার
        ব্রাউজারের ভেতরেই হয়: লেখা, পাতার ঠিকানা বা ফলাফল আমাদের বা অন্য কারো কাছে কখনো যায় না। আবহাওয়া দেখাতে এটা আপনার বেছে
        নেওয়া ইউনিয়ন বা জেলার সেই পূর্বাভাসই নামায়, যা futels.com-এ সবাই দেখে। আপনার লোকেশন দেখে শুধু আপনি &ldquo;আমার লোকেশন
        ব্যবহার করুন&rdquo; চালু করলে: তখন তা প্রায় ১০০ মিটারে গোল করে আমাদের সার্ভারে যায়, আপনার ইউনিয়ন চেনার জন্য; আমাদের সার্ভার
        তা রেখে দেয় না, লগেও লেখে না। আপনার জায়গা আর ভাষা আপনার ব্রাউজারেই থাকে। এক্সটেনশনে কোনো অ্যাকাউন্ট, অ্যানালিটিক্স বা
        বিজ্ঞাপন নেই, আর আপনি কোন পাতায় যান তা এটা পড়ে না।
      </p>

      <h2 id="api">Futels API আর AI কানেক্টর</h2>
      <p>
        পেইড API কী-র জন্য আমরা রাখি কী-টা যার নামে ও যে ইমেইলে বানানো, তার প্ল্যান, আর প্রতিদিন কতগুলো কল হয়েছে (৪০০ দিন)। ChatGPT বা
        Claude-এর মতো AI অ্যাপ “Sign in with Futels” দিয়ে যুক্ত করলে আমরা রাখি কোন অ্যাপকে অনুমতি দিয়েছেন, সেটা কোন কী ব্যবহার করে, আর
        আপনার অ্যাকাউন্টের আইডি, যাতে অ্যাপটা চলতে পারে; অ্যাপটা আপনার ইমেইল বা কী দেখতে পায় না। API-তে যা পাঠান তা শুধু সেই কলের উত্তর
        দিতে ব্যবহার হয়, রাখা হয় না; শুধু ওয়েবসাইট নিরাপত্তা যাচাই পাঁচ মিনিট রাখা হয়, যাতে আবার যাচাই করলে দ্রুত হয়।
      </p>

      <h2>কুকি</h2>
      <p>সেবা চালাতে যে কুকি দরকার সেগুলো ব্যবহার করি। আর কতজন সাইটে আসে, কোন পেজ বেশি দেখা হয় তা জানতে Google Analytics-এর কুকি ব্যবহার করি (Google Tag Manager দিয়ে)। বিজ্ঞাপনের কোনো কুকি নেই। ব্রাউজারের সেটিং বা Google-এর opt-out অ্যাড-অন দিয়ে Google Analytics বন্ধ রাখতে পারেন, তাতেও সাইট ঠিকমতো চলবে।</p>
      <div className="legal-table" role="table" aria-label="কুকি">
        <div role="row" className="legal-row legal-head">
          <span role="columnheader">কুকি</span>
          <span role="columnheader">কী কাজ করে</span>
          <span role="columnheader">কতদিন</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__session</span>
          <span role="cell">আমাদের সার্ভারকে জানায় যে আপনি লগইন করা আছেন (Clerk রাখে)</span>
          <span role="cell">অল্প সময়, লগইন থাকা অবস্থায় নবায়ন হয়</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__client_uat</span>
          <span role="cell">আপনি শেষ কবে লগইন বা লগআউট করেছেন তা সাইটকে জানায় (Clerk রাখে)</span>
          <span role="cell">লগআউট পর্যন্ত</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">__client</span>
          <span role="cell">Futels-এর জন্য Clerk-এর সাইন-ইন ঠিকানায় আপনাকে লগইন রাখে</span>
          <span role="cell">লগআউট পর্যন্ত</span>
        </div>
        <div role="row" className="legal-row">
          <span role="cell" className="mono">_ga, _ga_*</span>
          <span role="cell">আপনি কে তা না জানিয়ে কতবার সাইটে আসা হলো গোনে (Google Analytics রাখে)</span>
          <span role="cell">সর্বোচ্চ ২ বছর</span>
        </div>
      </div>

      <h2>আমরা আপনার তথ্য কীভাবে ব্যবহার করি</h2>
      <ul>
        <li>Futels চালাতে: আপনার অ্যাকাউন্ট আর আপনি যে পণ্য ব্যবহার করেন।</li>
        <li>দরকারি বার্তা পাঠাতে: সাইন-ইন কোড ও নিরাপত্তা সতর্কতা (Clerk পাঠায়), আর আপনার বার্তার উত্তর।</li>
        <li>অ্যাকাউন্ট নিরাপদ রাখতে ও অপব্যবহার ঠেকাতে।</li>
        <li>আর্লি অ্যাক্সেস তালিকায় যোগ দিলে, বেটা চালু হলে জানাতে।</li>
        <li>ইমেইলে খবরের জন্য সাবস্ক্রাইব করলে, Futels-এর খবর পাঠাতে। আমরা শুধু নিশ্চিত করা ঠিকানায় ইমেইল করি।</li>
        {TRAINING_SHARING_LIVE && <li>“Futels AI-কে শেখান” চালু করলে, Futels-এর নিজের AI মডেল শেখাতে আর পরীক্ষা করতে।</li>}
      </ul>
      <p>
        আমরা আপনার তথ্য বিক্রি করি না, বিজ্ঞাপনেও ব্যবহার করি না।{" "}
        {TRAINING_SHARING_LIVE
          ? "Futels AI-তে আপনার লেখা দিয়ে আমাদের নিজেদের AI শেখাই শুধু আপনি সেখানকার Settings-এ হ্যাঁ বললে।"
          : "Futels AI-তে আপনার লেখা দিয়ে আমাদের নিজেদের AI-ও শেখাই না।"}
      </p>

      <h2>আমাদের হয়ে কারা তথ্য প্রক্রিয়া করে</h2>
      <p>আমরা অল্প কয়েকটি সেবাদাতা ব্যবহার করি, একেকটি একেক কাজের জন্য:</p>
      <ul>
        <li><strong>Vercel</strong>: ওয়েবসাইট ও অ্যাপ হোস্ট করে।</li>
        <li><strong>Google Analytics</strong> (Google Tag Manager দিয়ে): কতজন আসে আর কোন পেজ দেখা হয়।</li>
        <li><strong>Clerk</strong>: সাইন-ইন চালায় ও আপনার অ্যাকাউন্ট রাখে।</li>
        <li><strong>MongoDB Atlas</strong>: আপনার অনুরোধ, যোগাযোগ ফর্মের বার্তা, আর্লি অ্যাক্সেস তালিকা, নিউজ ইমেইল তালিকা{TRAINING_SHARING_LIVE ? ", Futels AI-তে শেয়ার করা মেসেজ" : ""} আর Futels Climate-এর নোটিফিকেশন ঠিকানা রাখে।</li>
        <li><strong>Google</strong> (Gemini) ও <strong>NVIDIA</strong> (<strong>OpenRouter</strong>-এর মাধ্যমে): Futels AI-তে যে মডেলগুলো উত্তর দেয় সেগুলো চালায়, তাই সেখানে আপনার লেখা তারা পায়। নিজেদের সেবা ভালো করতেও সেটা কাজে লাগাতে পারে।</li>
        <li><strong>Upstash</strong>: ফ্রি সীমার জন্য Futels AI-তে কতগুলো অনুরোধ এলো তা গোনে।</li>
        <li><strong>Resend</strong>: আমাদের নোটিফিকেশন ও নিউজ ইমেইল পৌঁছে দেয়।</li>
        <li><strong>SSLCommerz</strong>: পেমেন্ট চালু হলে পেমেন্ট প্রক্রিয়া করে।</li>
        <li><strong>Open-Meteo</strong>: ফসলবন্ধু কৃষক অ্যাপের আবহাওয়ার পূর্বাভাস দেয় (শুধু গোল করা অবস্থান পায়)।</li>
        <li><strong>ব্রাউজারের পুশ সেবা</strong> (আপনার ব্রাউজার অনুযায়ী Google, Mozilla, Microsoft বা Apple): চালু করলে Futels Climate-এর নোটিফিকেশন পৌঁছে দেয়।</li>
      </ul>

      <h2>কতদিন রাখি</h2>
      <ul>
        <li>অ্যাকাউন্টের তথ্য: আপনি অ্যাকাউন্ট মুছে দেওয়া (Account and security) বা আমাদের বলা পর্যন্ত।</li>
        <li>আর্লি অ্যাক্সেসের ইমেইল: আপনি সরিয়ে দিতে বলা পর্যন্ত।</li>
        <li>নিউজ ইমেইল তালিকা: আপনি আনসাবস্ক্রাইব করা পর্যন্ত (প্রতিটি ইমেইলে এক ক্লিকের লিংক আছে)। এরপর শুধু এটুকু লিখে রাখি যে আপনি আনসাবস্ক্রাইব করেছেন, যাতে আর ইমেইল না যায়।</li>
        <li>বার্তা ও প্রজেক্টের অনুরোধ: আপনি মুছে দিতে বলা পর্যন্ত।</li>
        <li>Futels AI: {TRAINING_SHARING_LIVE && "নিজে শেয়ার না করলে "}আপনার লেখা বা AI-এর উত্তর আমরা রাখি না। অনুরোধের হিসাব এক দিনের মধ্যে মুছে যায়। Google, NVIDIA আর OpenRouter কতদিন রাখে, তা তাদের নিজেদের নিয়মে।</li>
        {TRAINING_SHARING_LIVE && (
          <>
            <li>Futels AI-কে শেখাতে শেয়ার করা মেসেজ: ১২ মাস। তার আগে শেয়ার বন্ধ করলে বা অ্যাকাউন্ট মুছলে তখনই মুছে যায়।</li>
            <li>শেয়ারে আপনার হ্যাঁ বলার রেকর্ড (অ্যাকাউন্টের আইডি, তারিখ ও সময়, আর যে লেখা পড়ে রাজি হয়েছিলেন): শেয়ার বন্ধ করার পর আরও ৫ বছর, অ্যাকাউন্ট মুছলেও। কারণ আইন বলে, দরকার হলে সেটা আমাদের দেখাতে পারতে হবে।</li>
          </>
        )}
      </ul>

      <h2>আপনার পছন্দ</h2>
      <p>
        Account and security-তে আপনি নিজেই নাম, ইমেইল, ফোন ও পাসওয়ার্ড বদলাতে পারেন, আর পাঠানো সবকিছুসহ অ্যাকাউন্ট মুছে দিতে
        পারেন। আপনার তথ্যের একটি কপি চাইতে, কাদের সেটা দেওয়া হয়েছে জানতে, বা তথ্য ঠিক করতে কিংবা মুছে দিতে বলতেও পারেন। আপনার
        অ্যাকাউন্টের ঠিকানা থেকে{" "}
        <a href="mailto:support@futels.tech">support@futels.tech</a>-এ ইমেইল করুন, আমরা ৩০ দিনের মধ্যে উত্তর দেব। যেকোনো সময়
        Account and security-তে ২-ধাপ লগইন চালু করতে পারেন।
      </p>
      <p>আমাদের উত্তরে সন্তুষ্ট না হলে জাতীয় উপাত্ত ব্যবস্থাপনা কর্তৃপক্ষের কাছে অভিযোগ করতে পারেন।</p>

      <h2>নিরাপত্তা</h2>
      <p>
        আমরা আপনার অ্যাকাউন্ট ও তথ্য কীভাবে সুরক্ষিত রাখি তা লেখা আছে আমাদের{" "}
        <a href="/trust">আস্থা ও নিরাপত্তা</a> পেজে।
      </p>

      <h2>শিশু</h2>
      <p>Futels ব্যবসার জন্য একটি টুল, শিশুদের জন্য নয়। Futels AI শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।</p>

      <h2>এই নীতির পরিবর্তন</h2>
      <p>
        এই নীতি বদলালে ওপরের তারিখ হালনাগাদ করব। গুরুত্বপূর্ণ পরিবর্তন কার্যকর হওয়ার আগে অ্যাকাউন্টধারীদের ইমেইলেও জানাব।
      </p>
    </LegalPage>
  );
}
