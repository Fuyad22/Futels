import { LegalPage } from "@/components/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/refund",
  title: "Refund and cancellation policy",
  description:
    "When Futels refunds a payment, how to cancel a subscription or a project, and how long a refund takes.",
});

export default function RefundPage() {
  return (
    <LegalPage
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
