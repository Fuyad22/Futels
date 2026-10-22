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
        <li>Passwords are stored only as scrypt hashes, a slow, memory-hard algorithm built to resist cracking.</li>
        <li>
          Two-factor authentication with any authenticator app, plus ten single-use backup codes. A code can&rsquo;t be
          used twice.
        </li>
        <li>Authenticator secrets are encrypted with AES-256-GCM. Backup codes are stored only as hashes.</li>
        <li>Wrong email and wrong password give the same message, so the login form can&rsquo;t be used to find accounts.</li>
        <li>Login, sign-up, two-factor and email actions are rate-limited to slow down guessing and abuse.</li>
        <li>
          Email verification links work once, expire after 24 hours, and are confirmed with a button, so email security
          scanners can&rsquo;t use them up.
        </li>
        <li>
          Password reset links work once and expire after an hour. Asking for one gives the same answer whether or not an
          account exists, and resetting signs out every device. Two-factor is still required at the next login.
        </li>
        <li>We email you whenever your password or email address changes, so you&rsquo;d notice if it wasn&rsquo;t you.</li>
        <li>Changing your email needs your password and a link sent to the new address; the old address is told.</li>
      </ul>

      <h2>Sessions</h2>
      <ul>
        <li>Each login gets a random 256-bit token. The database stores only its SHA-256 hash.</li>
        <li>Session cookies are HttpOnly, Secure and SameSite=Lax, and expire after 30 days.</li>
        <li>Logging out deletes the session on our side, not just in your browser.</li>
        <li>Changing your password signs out your other devices, and you can sign them out yourself at any time.</li>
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
        We use Vercel for hosting, MongoDB Atlas for the database, Resend for email and Stripe for payments. We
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
        If you find a security problem, email <a href="mailto:hello@futels.com">hello@futels.com</a> with the steps to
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
