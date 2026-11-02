import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy policy",
  description: "What Futels collects, why, who processes it, how long we keep it, and how to ask for a copy or deletion.",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy policy"
      updated="22 October 2026"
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
          <strong>Your account.</strong> Your name and the email address or phone number you sign in with, plus your
          password (hashed) and two-step login settings if you use them. These are held by Clerk, our sign-in provider;
          Futels never sees your password. If you sign in with Google, Clerk receives your name, email and profile picture
          from Google.
        </li>
        <li>
          <strong>Approval requests you create.</strong> Your client&rsquo;s name and email, the project title, file
          name, your notes, the deposit amount, the request&rsquo;s status and its dates and times.
        </li>
        <li>
          <strong>Your clients&rsquo; responses.</strong> When a client opens a review link, we store the notes they
          leave and whether they approve or ask for changes. Clients don&rsquo;t need an account.
        </li>
        <li>
          <strong>Payments, once switched on.</strong> Card payments are handled by Stripe. Card details go straight
          to Stripe; Futels never sees or stores them.
        </li>
        <li>
          <strong>Technical data.</strong> Your IP address is used briefly, in memory, to block abuse such as repeated
          login attempts. It isn&rsquo;t saved in our database. Our hosting provider keeps standard request logs.
        </li>
      </ul>

      <h2>The ফসলবন্ধু farmer app</h2>
      <p>
        If you choose &ldquo;use my location&rdquo; for the weather, the app sends your location rounded to about
        100 m to our server, which replies with the name of your union, paurashava or city-corporation ward, and
        sends it rounded to about 1 km to Open-Meteo for the forecast. Our server doesn&rsquo;t store or log it. Only
        the place name and the 1 km location are saved, on your phone or in your browser, and they aren&rsquo;t used
        for anything else. You can switch back to a district at any time, and the price notebook stays on your
        device too. Area boundaries come from the Bangladesh Bureau of Statistics via geoBoundaries
        (CC BY 3.0 IGO). The photo check runs inside your browser: leaf photos are checked on your
        phone and are never uploaded to us or anyone else.
      </p>

      <h2>Cookies</h2>
      <p>We only use cookies that the service needs to work. No advertising, analytics or tracking cookies.</p>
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
      </div>

      <h2>How we use your data</h2>
      <ul>
        <li>To run Futels: your account, your requests and your clients&rsquo; responses.</li>
        <li>
          To send messages you need: sign-in codes and security alerts (sent by Clerk), and notifications when a client
          acts on a request.
        </li>
        <li>To keep accounts safe and stop abuse.</li>
        <li>If you joined the early-access list, to tell you when the beta opens.</li>
      </ul>
      <p>We don&rsquo;t sell your data, and we don&rsquo;t use it for advertising.</p>

      <h2>Who processes it for us</h2>
      <p>We use a small number of providers, each only for its own job:</p>
      <ul>
        <li><strong>Vercel</strong>: hosts the website and app.</li>
        <li><strong>Clerk</strong>: runs sign-in and stores your account.</li>
        <li><strong>MongoDB Atlas</strong>: stores your requests and the early-access list.</li>
        <li><strong>Resend</strong>: delivers our notification emails.</li>
        <li><strong>Stripe</strong>: processes payments, once payments are switched on.</li>
        <li><strong>Open-Meteo</strong>: weather forecasts for the ফসলবন্ধু farmer app (receives only a rounded location).</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account data: until you delete your account (Account and security) or ask us to.</li>
        <li>Early-access emails: until you ask to be removed.</li>
        <li>Approval requests: until you, or we at your request, delete them.</li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can change your name, email, phone and password, and delete your account with everything you&rsquo;ve
        sent, yourself in Account and security. You can also ask for a copy of your data or ask us to correct or delete
        it. Email{" "}
        <a href="mailto:support@futels.tech">support@futels.tech</a> from the address on your account and we&rsquo;ll reply
        within 30 days. You can turn on two-step login any time in Account and security.
      </p>

      <h2>Security</h2>
      <p>
        How we protect your account and your clients&rsquo; work is described on our{" "}
        <a href="/trust">Trust &amp; security</a> page.
      </p>

      <h2>Children</h2>
      <p>Futels is a tool for businesses and isn&rsquo;t meant for children.</p>

      <h2>Changes to this policy</h2>
      <p>
        If we change this policy we&rsquo;ll update the date at the top. For important changes, we&rsquo;ll also email
        account holders before they take effect.
      </p>
    </LegalPage>
  );
}
