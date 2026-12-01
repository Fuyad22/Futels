import Link from "next/link";
import { redirect } from "next/navigation";
import { APPROVALS_LIVE } from "@/lib/products";
import { AppHeader } from "@/components/app-header";
import { ArrowLeftIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Turnstile } from "@/components/turnstile";
import { createApprovalRequestAction } from "@/lib/actions";
import { requireUser } from "@/lib/auth/session";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "New request",
  robots: PRIVATE_PAGE,
};

export default async function NewRequestPage() {
  if (!APPROVALS_LIVE) redirect("/dashboard");
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="new" />

      <div className="mx-auto max-w-[620px] px-6 py-12">
        <Link
          href="/approvals"
          className="mb-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-muted transition-colors hover:text-ink"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Approvals
        </Link>
        <h1 className="mb-8 font-display text-[1.8rem] font-bold tracking-tight">
          New request
        </h1>

        <form
          action={createApprovalRequestAction}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-9 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="clientName">Client name</Label>
            <Input
              id="clientName"
              name="clientName"
              placeholder="Nusrat Jahan"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="clientEmail">Client email</Label>
            <Input
              id="clientEmail"
              name="clientEmail"
              type="email"
              placeholder="nusrat.jahan@example.com"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="projectTitle">Project title</Label>
            <Input
              id="projectTitle"
              name="projectTitle"
              placeholder="Homepage redesign, round 1"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="deliverableLabel">Deliverable</Label>
            <Input
              id="deliverableLabel"
              name="deliverableLabel"
              placeholder="homepage-v1.pdf"
              required
            />
            <p className="text-[12.5px] text-black/40">
              File uploads arrive with storage in the backend milestone — for
              now, name the file you&rsquo;d attach.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note">Note to client (optional)</Label>
            <Textarea
              id="note"
              name="note"
              rows={3}
              placeholder="Here's the first pass based on our kickoff call."
            />
          </div>

          <div className="flex flex-col gap-1.5" style={{ maxWidth: 200 }}>
            <Label htmlFor="depositAmount">Deposit amount</Label>
            <div className="flex items-center rounded-lg border border-black/15 px-3.5 py-2.5 transition-colors duration-150 focus-within:border-brass focus-within:ring-2 focus-within:ring-brass/40 hover:border-black/25">
              <span className="mr-1 text-muted">$</span>
              <input
                id="depositAmount"
                name="depositAmount"
                type="number"
                min="0"
                step="1"
                placeholder="300"
                required
                className="w-full text-[14.5px] text-ink outline-none"
              />
            </div>
          </div>

          <Turnstile />

          <div className="mt-2 flex items-center gap-3">
            <SubmitButton pendingLabel="Sending…">Send for approval</SubmitButton>
            <Link href="/approvals" className={buttonVariants({ variant: "secondary" })}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
