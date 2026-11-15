"use client";

import { useActionState, useState } from "react";
import { submitPaymentAction, type PayState } from "@/lib/payment-actions";
import { SubmitButton } from "@/components/ui/submit-button";

const INITIAL: PayState = { status: "idle" };

const field =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10";

/** The bKash number with a Copy button. */
export function CopyNumber({ number, bn }: { number: string; bn: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono text-[17px] font-semibold tracking-wide text-ink">{number}</span>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(number).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          });
        }}
        className="rounded-lg border border-line bg-white px-2.5 py-1 text-[12.5px] font-medium text-ink transition hover:bg-paper"
      >
        {copied ? (bn ? "কপি হয়েছে" : "Copied") : bn ? "কপি" : "Copy"}
      </button>
    </span>
  );
}

/** "I have paid": the sender number and TrxID, checked by hand afterwards. */
export function PayForm({ item, period, bn }: { item: string; period: "month" | "year"; bn: boolean }) {
  const [state, action] = useActionState(submitPaymentAction, INITIAL);
  const L = (en: string, b: string) => (bn ? b : en);

  if (state.status === "confirmed") {
    const until = new Date(state.paidUntil).toLocaleDateString(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
    return (
      <div role="status" className="rounded-2xl border border-sage-bg bg-sage-bg/50 p-5 text-[14.5px] leading-relaxed text-sage-text">
        <p className="font-semibold">{L("Payment confirmed. Thank you!", "পেমেন্ট নিশ্চিত হয়েছে। ধন্যবাদ!")}</p>
        <p className="mt-1.5">
          {L(`We found TrxID ${state.trxId} (৳${state.amountBdt}). It's active until ${until}.`, `TrxID ${state.trxId} (৳${state.amountBdt}) পেয়েছি। ${until} পর্যন্ত চালু থাকবে।`)}
        </p>
        <a href="/dashboard/payments" className="mt-3 inline-block font-semibold underline underline-offset-4">
          {L("See your payments", "আপনার পেমেন্টগুলো দেখুন")}
        </a>
      </div>
    );
  }

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-2xl border border-sage-bg bg-sage-bg/50 p-5 text-[14.5px] leading-relaxed text-sage-text">
        <p className="font-semibold">{L("Thank you! We've got your payment details.", "ধন্যবাদ! আপনার পেমেন্টের তথ্য পেয়েছি।")}</p>
        <p className="mt-1.5">
          {L(
            `We'll match TrxID ${state.trxId} (৳${state.amountBdt}) with our bKash account and confirm by email, usually within minutes, at most a few hours.`,
            `TrxID ${state.trxId} (৳${state.amountBdt}) আমাদের বিকাশে মিলিয়ে দেখে ইমেইলে জানাবো, সাধারণত কয়েক মিনিটে, বড়জোর কয়েক ঘণ্টায়।`,
          )}
        </p>
        <a href="/dashboard/payments" className="mt-3 inline-block font-semibold underline underline-offset-4">
          {L("See your payments", "আপনার পেমেন্টগুলো দেখুন")}
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="item" value={item} />
      <input type="hidden" name="period" value={period} />
      <div>
        <label htmlFor="pay-sender" className="mb-1.5 block text-[14px] font-medium text-ink">
          {L("Your bKash number (the one you paid from)", "আপনার বিকাশ নম্বর (যেটা থেকে পাঠিয়েছেন)")}
        </label>
        <input id="pay-sender" name="sender" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className={field} required />
      </div>
      <div>
        <label htmlFor="pay-trx" className="mb-1.5 block text-[14px] font-medium text-ink">
          {L("TrxID (from the bKash message)", "TrxID (বিকাশ মেসেজ থেকে)")}
        </label>
        <input
          id="pay-trx"
          name="trx"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="9A1B2C3D4E"
          className={`${field} font-mono uppercase tracking-wider`}
          required
        />
      </div>
      {state.status === "error" ? (
        <p role="alert" className="rounded-xl border border-[#f3c9bb] bg-[#fdf1ec] px-3.5 py-2.5 text-[13.5px] text-[#a5320f]">
          {bn ? state.message.bn : state.message.en}
        </p>
      ) : null}
      <SubmitButton className="h-11 w-full" pendingLabel={L("Sending…", "পাঠানো হচ্ছে…")}>
        {L("I have paid", "টাকা পাঠিয়েছি")}
      </SubmitButton>
    </form>
  );
}
