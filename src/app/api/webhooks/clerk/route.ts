import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { deleteApprovalRequestsForOwner } from "@/lib/data";

// Clerk calls this when an account changes. When someone deletes their account
// (in Account and security), everything they sent goes with it. Needs
// CLERK_WEBHOOK_SIGNING_SECRET, from the endpoint added in the Clerk dashboard.
export async function POST(request: NextRequest) {
  let event;
  try {
    event = await verifyWebhook(request);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event.type === "user.deleted" && event.data.id) {
    await deleteApprovalRequestsForOwner(event.data.id);
  }
  return new Response("ok");
}
