"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon } from "@/components/icons";
import { changePlanAction, deleteKeyAction, extendKeyAction, makeKeyAction, setKeyActiveAction, type MakeKeyState } from "@/lib/api/admin-actions";

// The "API keys" admin page's form and buttons (app/admin/api).

const control =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:ring-2 focus:ring-ink/10";
const label = "flex flex-col gap-1.5 text-[14px] font-medium text-ink";

export function MakeKeyForm({ plans }: { plans: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<MakeKeyState, FormData>(makeKeyAction, { status: "idle" });
  const [copied, setCopied] = useState<number | null>(null);
  return (
    <form action={action} className="mt-4 flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Customer or company
          <input name="name" required maxLength={120} placeholder="Dhaka Daily News" autoComplete="off" className={control} />
        </label>
        <label className={label}>
          Their email
          <input name="email" type="email" required maxLength={200} placeholder="dev@example.com" autoComplete="off" className={control} />
        </label>
        <label className={label}>
          Plan
          <select name="plan" className={control} defaultValue="starter">
            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.label}</option>)}
          </select>
        </label>
        <label className={label}>
          Paid for
          <select name="months" className={control} defaultValue="1">
            <option value="1">1 month</option>
            <option value="3">3 months</option>
            <option value="6">6 months</option>
            <option value="12">12 months</option>
            <option value="0">No end date (our own use, partners)</option>
          </select>
        </label>
      </div>
      <label className={label}>
        Note <span className="font-normal text-muted">(optional: how they paid, invoice number)</span>
        <input name="note" maxLength={300} placeholder="bKash TrxID 9XY…, 18 Dec" autoComplete="off" className={control} />
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={pending} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
          {pending ? "Making the key…" : "Make API key"}
        </button>
        <p className="text-[13px] text-muted">Make a key only after the payment has arrived.</p>
      </div>
      <div aria-live="polite">
        {state.status === "made" && !pending && (
          <div className="flex flex-col gap-3 rounded-2xl bg-[#e6f0ea] px-4 py-4 text-[14px] text-[#24493a]">
            <p className="flex items-start gap-2 font-semibold">
              <CheckIcon className="mt-0.5 h-4 w-4 flex-none" /> Key made for {state.name}. Copy it now: it is shown only this once.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-xl bg-white px-3 py-2 font-mono text-[13.5px] break-all text-ink select-all">{state.key}</code>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(state.key).then(() => setCopied(state.at))}
                className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-[13.5px] font-semibold text-ink transition hover:bg-white/70"
              >
                {copied === state.at ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-[13px]">Send it to the customer privately (not in a public chat), with the link futels.com/developers.</p>
          </div>
        )}
        {state.status === "error" && !pending && <p className="rounded-2xl bg-[#fbeceb] px-4 py-3 text-[14px] text-[#8c1d18]">{state.message}</p>}
      </div>
    </form>
  );
}

function Busy({ children, busy, danger, name }: { children: string; busy: string; danger?: boolean; name: string }) {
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

export function KeyButtons({ id, name, active, plan, paidUntil, plans }: { id: string; name: string; active: boolean; plan: string; paidUntil: string | null; plans: { id: string; label: string }[] }) {
  const [months, setMonths] = useState(1);
  return (
    <div className="-mx-3.5 flex flex-wrap items-center gap-y-1 sm:mx-0 sm:flex-none">
      <form action={() => extendKeyAction(id, paidUntil, months)} className="flex items-center">
        <select aria-label={`Months to add for ${name}`} value={months} onChange={(e) => setMonths(Number(e.target.value))} className="h-9 rounded-full border border-line bg-white px-2.5 text-[13px]">
          {[1, 3, 6, 12].map((m) => <option key={m} value={m}>+{m} mo</option>)}
        </select>
        <Busy name={name} busy="Saving…">Paid</Busy>
      </form>
      <select
        aria-label={`Plan for ${name}`}
        defaultValue={plan}
        onChange={(e) => changePlanAction(id, e.target.value)}
        className="h-9 rounded-full border border-line bg-white px-2.5 text-[13px]"
      >
        {plans.map((p) => <option key={p.id} value={p.id}>{p.label.split(":")[0]}</option>)}
      </select>
      <form action={() => setKeyActiveAction(id, !active)}>
        <Busy name={name} busy="Saving…">{active ? "Turn off" : "Turn on"}</Busy>
      </form>
      <form
        action={() => deleteKeyAction(id)}
        onSubmit={(event) => {
          if (!window.confirm(`Delete ${name}'s key? Their apps stop working at once and the key can't be brought back.`)) event.preventDefault();
        }}
      >
        <Busy name={name} busy="Deleting…" danger>Delete</Busy>
      </form>
    </div>
  );
}
