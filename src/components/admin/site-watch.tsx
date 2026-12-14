"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon } from "@/components/icons";
import { addSiteAction, checkSiteNowAction, removeSiteAction, setWatchingAction, type AddSiteState } from "@/lib/site-watch-actions";

// The "Website watch" admin page's form and buttons (app/admin/security).

const control =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:ring-2 focus:ring-ink/10";
const label = "flex flex-col gap-1.5 text-[14px] font-medium text-ink";

export function AddSiteForm({ plans }: { plans: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<AddSiteState, FormData>(async (previous, formData) => {
    const next = await addSiteAction(previous, formData);
    if (next.status === "added") formRef.current?.reset();
    return next;
  }, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  // Sent by hand, so a mistake doesn't clear what was typed.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form ref={formRef} onSubmit={submit} className="mt-4 flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Website address
          <input name="host" required maxLength={300} placeholder="yourshop.com" autoCapitalize="none" autoComplete="off" spellCheck={false} inputMode="url" className={control} />
        </label>
        <label className={label}>
          Customer&rsquo;s email
          <input name="email" type="email" required maxLength={200} placeholder="owner@yourshop.com" autoComplete="off" className={control} />
        </label>
        <label className={label}>
          Plan
          <select name="plan" className={control}>
            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.label}</option>)}
          </select>
        </label>
        <label className={label}>
          Alerts in
          <select name="lang" className={control}>
            <option value="bn">বাংলা</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <label className="flex items-start gap-2.5 text-[14px]">
        <input type="checkbox" name="permission" value="yes" required className="mt-0.5 h-4 w-4 flex-none accent-ink" />
        The customer owns this website, or has permission to have it checked, and wants these emails.
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={pending} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
          {pending ? "Checking the website…" : "Start watching"}
        </button>
        <p className="text-[13px] text-muted">We check it once now. The customer gets no email until something needs attention.</p>
      </div>
      <div aria-live="polite">
        {state.status === "added" && !pending && (
          <p className="flex items-start gap-2 rounded-2xl bg-[#e6f0ea] px-4 py-3 text-[14px] text-[#24493a]">
            <CheckIcon className="mt-0.5 h-4 w-4 flex-none" /> {state.message}
          </p>
        )}
        {state.status === "error" && !pending && <p className="rounded-2xl bg-[#fbeceb] px-4 py-3 text-[14px] text-[#8c1d18]">{state.message}</p>}
      </div>
    </form>
  );
}

function RowButton({ children, busy, danger, name }: { children: string; busy: string; danger?: boolean; name: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${children}: ${name}`}
      className={`inline-flex h-10 items-center rounded-full px-3.5 text-[13.5px] font-semibold transition disabled:opacity-50 ${danger ? "text-[#b3261e] hover:bg-[#b3261e]/5" : "text-ink hover:bg-black/[0.05]"}`}
    >
      {pending ? busy : children}
    </button>
  );
}

export function SiteButtons({ id, host, active }: { id: string; host: string; active: boolean }) {
  return (
    <div className="-mx-3.5 flex flex-wrap items-center sm:mx-0 sm:flex-none">
      {active && (
        <form action={checkSiteNowAction}>
          <input type="hidden" name="id" value={id} />
          <RowButton name={host} busy="Checking…">Check now</RowButton>
        </form>
      )}
      <form action={setWatchingAction}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="active" value={active ? "no" : "yes"} />
        <RowButton name={host} busy="Saving…">{active ? "Pause" : "Start again"}</RowButton>
      </form>
      <form
        action={removeSiteAction}
        onSubmit={(event) => {
          if (!window.confirm(`Stop watching ${host} and delete its history? This can't be undone.`)) event.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <RowButton name={host} busy="Removing…" danger>Remove</RowButton>
      </form>
    </div>
  );
}
