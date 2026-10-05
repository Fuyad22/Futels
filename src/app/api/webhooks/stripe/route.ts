import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { updateApprovalStatus } from "@/lib/data";
import { escapeHtml } from "@/lib/email";
import { notifyOwner } from "@/lib/notify";

export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 400 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!webhookSecret || !signature) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 400 });
  }

  const body = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const token = session.metadata?.token;
    if (token) {
      const updated = await updateApprovalStatus(token, "deposit_paid");
      if (updated) {
        await notifyOwner(
          updated,
          `Deposit paid — ${updated.clientName}`,
          `<p><strong>${escapeHtml(updated.clientName)}</strong> paid the deposit for <strong>${escapeHtml(updated.projectTitle)}</strong>.</p>`
        );
      }
    }
  }

  return NextResponse.json({ received: true });
}
