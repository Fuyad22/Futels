import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The rules for using Futels: accounts, acceptable use, your content, payments and the beta.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of service"
      updated="19 October 2026"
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
        <li>Keep your password private. We recommend turning on two-factor authentication.</li>
        <li>You&rsquo;re responsible for what happens in your account.</li>
        <li>
          Tell us straight away at <a href="mailto:hello@futels.com">hello@futels.com</a> if you think someone else has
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
        <a href="/trust#disclosure">responsible disclosure guidelines</a>.
      </p>

      <h2>4. Your content</h2>
      <p>
        What you write and upload stays yours. You let Futels store, process and show it only as needed to run the
        service, for example showing a request to the client you sent it to.
      </p>
      <p>
        <strong>Review links:</strong> anyone with a request&rsquo;s link can open it, so share it only with your
        client.
      </p>

      <h2>5. Payments</h2>
      <p>
        Futels is free during the beta. When payments are switched on, they&rsquo;re processed by Stripe under
        Stripe&rsquo;s terms, and prices are always shown before you pay.
      </p>

      <h2>6. Custom work</h2>
      <p>
        Projects through Futels Developer are agreed separately in writing (a quote or contract), which covers scope,
        price and ownership for that project.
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
        Questions about these terms: <a href="mailto:hello@futels.com">hello@futels.com</a>.
      </p>
    </LegalPage>
  );
}
