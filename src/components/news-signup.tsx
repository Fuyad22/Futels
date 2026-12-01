"use client";

import { useActionState, useEffect } from "react";
import { subscribeNewsAction, type NewsSignupState } from "@/lib/news-actions";
import type { Lang } from "@/lib/i18n-paths";
import { Turnstile } from "@/components/turnstile";

const INITIAL_STATE: NewsSignupState = { status: "idle" };

// Its few words in both languages, so this client component needs no dictionary.
const TEXT = {
  en: {
    title: "Get Futels news by email",
    hint: "A short email when we publish something new. No spam, and you can unsubscribe in one click.",
    email: "Email address",
    join: "Subscribe",
    joining: "Subscribing…",
    check: "Almost done. We sent you an email: open it and tap the button to confirm.",
    saved: "You’re on the list. We’ll email you when we publish news.",
    mailSubject: "News subscription",
    mailBody: (email: string) => `Please add me to the Futels news email list.\n\nMy email: ${email}`,
  },
  bn: {
    title: "ইমেইলে Futels-এর খবর পান",
    hint: "নতুন কিছু প্রকাশ করলে একটি ছোট ইমেইল। কোনো স্প্যাম নেই, এক ক্লিকেই আনসাবস্ক্রাইব করা যায়।",
    email: "ইমেইল ঠিকানা",
    join: "সাবস্ক্রাইব",
    joining: "যোগ হচ্ছে…",
    check: "প্রায় শেষ। আমরা একটি ইমেইল পাঠিয়েছি: খুলে বোতামে চাপ দিয়ে নিশ্চিত করুন।",
    saved: "আপনি তালিকায় আছেন। খবর প্রকাশ করলে আমরা ইমেইল করব।",
    mailSubject: "নিউজ সাবস্ক্রিপশন",
    mailBody: (email: string) => `আমাকে Futels-এর নিউজ ইমেইল তালিকায় যোগ করুন।\n\nআমার ইমেইল: ${email}`,
  },
};

export function NewsSignup({ lang = "en" }: { lang?: Lang }) {
  const text = TEXT[lang];
  const [state, formAction, pending] = useActionState(subscribeNewsAction, INITIAL_STATE);

  // Without a database (e.g. a local preview) the signup goes out as a prefilled email.
  useEffect(() => {
    if (state.status !== "fallback") return;
    window.location.href = `mailto:support@futels.tech?subject=${encodeURIComponent(text.mailSubject)}&body=${encodeURIComponent(text.mailBody(state.email))}`;
  }, [state, text]);

  return (
    <section className="news-signup" aria-labelledby="news-signup-title">
      <h2 id="news-signup-title" className="news-signup-title">{text.title}</h2>
      {state.status === "sent" ? (
        <p className="news-signup-done" role="status">{state.emailed ? text.check : text.saved}</p>
      ) : (
        <>
          <p className="news-signup-hint">{text.hint}</p>
          <form className="news-signup-row" action={formAction}>
            <input type="hidden" name="lang" value={lang} />
            <input
              type="email"
              name="email"
              className="news-signup-input"
              placeholder="you@example.com"
              aria-label={text.email}
              autoComplete="email"
              required
            />
            <input type="text" name="company" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <Turnstile appearance="interaction-only" size="flexible" style={{ flexBasis: "100%", order: 1 }} />
            <button type="submit" className="pill pill-dark" disabled={pending}>
              {pending ? text.joining : text.join}
            </button>
            {state.status === "error" && <p className="news-signup-error" role="alert">{state.message}</p>}
          </form>
        </>
      )}
    </section>
  );
}
