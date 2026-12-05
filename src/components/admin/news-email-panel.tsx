"use client";

import { useActionState, useState } from "react";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { deleteNewsAction, sendNewsEmailAction, type SendNewsState } from "@/lib/news-admin-actions";

const card = "rounded-[22px] bg-surface p-5 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-30px_rgba(20,20,30,0.3)] sm:p-6";

/** Email a published post to the news list: once per post, after ticking a box to confirm. */
export function NewsEmailPanel({
  id,
  published,
  emailed,
  subscribers,
  emailReady,
  dirty,
}: {
  id: string;
  published: boolean;
  /** Already sent: when, and to how many. */
  emailed?: { status: string; at: string; sent: number; total: number; when: string };
  subscribers: { total: number; bn: number; en: number } | null;
  emailReady: boolean;
  dirty?: boolean;
}) {
  const [state, action, pending] = useActionState<SendNewsState, FormData>(sendNewsEmailAction, { status: "idle" });
  const [confirmed, setConfirmed] = useState(false);

  const done = state.status === "sent" ? { sent: state.sent, total: state.total } : emailed ? { sent: emailed.sent, total: emailed.total } : null;

  return (
    <section className={card} aria-labelledby="email-title">
      <h2 id="email-title" className="text-[15px] font-semibold">Email to subscribers</h2>
      {done ? (
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#e6f0ea] px-4 py-3 text-[14px] text-[#24493a]">
          <CheckIcon className="mt-0.5 h-4 w-4 flex-none" />
          <span>
            Sent to {done.sent} of {done.total} {done.total === 1 ? "person" : "people"}
            {emailed?.when ? ` on ${emailed.when}` : ""}. A post is only ever emailed once.
            {done.sent < done.total && " Some couldn't be sent; the server log says why."}
          </span>
        </p>
      ) : !published ? (
        <p className="mt-2 text-[14px] text-muted">Publish the post first. Then you can email it to everyone on the news list.</p>
      ) : !emailReady ? (
        <p className="mt-2 text-[14px] text-muted">Email isn&rsquo;t set up here (RESEND_API_KEY and EMAIL_FROM are needed in Vercel).</p>
      ) : !subscribers || subscribers.total === 0 ? (
        <p className="mt-2 text-[14px] text-muted">Nobody has confirmed the news email list yet.</p>
      ) : (
        <form action={action} className="mt-3 flex flex-col gap-4">
          <input type="hidden" name="id" value={id} />
          <p className="text-[14px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">{subscribers.total} {subscribers.total === 1 ? "person" : "people"}</span> will get the title, the summary and a link to the post ({subscribers.bn} in Bangla, {subscribers.en} in English). You can only send each post once.
          </p>
          {dirty && <p className="rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[13.5px] text-[#7a4a10]">Save your changes first: the email uses the saved post.</p>}
          <label className="flex items-start gap-2.5 text-[14px]">
            <input type="checkbox" name="confirm" value="yes" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 accent-ink" />
            I&rsquo;ve checked the post. Send it to {subscribers.total} {subscribers.total === 1 ? "person" : "people"}.
          </label>
          <button
            type="submit"
            disabled={!confirmed || pending || dirty}
            className={cn("inline-flex h-10 items-center justify-center self-start rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40")}
          >
            {pending ? "Sending…" : "Send email"}
          </button>
          {state.status === "error" && <p className="text-[13.5px] text-[#b3261e]" role="alert">{state.message}</p>}
        </form>
      )}
    </section>
  );
}

/** Delete a post for good, after a confirmation. */
export function DeleteNewsButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteNewsAction}
      onSubmit={(event) => {
        if (!window.confirm(`Delete "${title}" for good? It disappears from the site and can't be brought back.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-[14px] font-semibold text-[#b3261e] underline-offset-4 hover:underline">
        Delete this post
      </button>
    </form>
  );
}
