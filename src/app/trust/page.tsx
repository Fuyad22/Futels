import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/trust",
  title: "Trust & security",
  description:
    "How Futels protects accounts, sessions, payments and your clients' work, what is still in progress, and how to report a vulnerability.",
});

// Every statement here must stay true to the code. Update this page when the
// security setup changes.
export default function TrustPage() {
  return (
    <LegalPage
      eyebrow="Trust"
      title="Trust & security"
      updated="22 October 2026"
      intro="Futels handles your clients’ work and, soon, payments. Here is exactly how we protect them, and what’s still in progress."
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
          Deleting your account removes it from Clerk, and the approval requests you sent are deleted from our database
          at the same time.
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
          Camera and microphone access are switched off for the whole site. Location is too, except in the
          ফসলবন্ধু farmer app, which can ask for your approximate location to show the local weather.
        </li>
      </ul>

      <h2>Your clients&rsquo; work</h2>
      <ul>
        <li>Each request has its own link containing a random code, and only you see your requests in your dashboard.</li>
        <li>Anyone with a request&rsquo;s link can open it, so share it only with your client.</li>
      </ul>

      <h2>Payments</h2>
      <ul>
        <li>Card payments are handled by Stripe. Card details never touch Futels&rsquo; servers.</li>
        <li>Payment notifications from Stripe are accepted only with a valid signature.</li>
      </ul>

      <h2>Data and providers</h2>
      <p>
        We use Vercel for hosting, Clerk for sign-in, MongoDB Atlas for the database, Resend for email and Stripe for payments. We
        don&rsquo;t sell data and don&rsquo;t use advertising or tracking cookies. Full details are in the{" "}
        <a href="/privacy">privacy policy</a>.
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
