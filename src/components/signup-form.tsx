"use client";

import { useActionState, useEffect } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { joinWaitlistAction, type WaitlistState } from "@/lib/actions";
import type { Lang } from "@/lib/i18n-paths";
import { Turnstile } from "@/components/turnstile";

const INITIAL_STATE: WaitlistState = { status: "idle" };
const CAPTCHA_STYLE = { flexBasis: "100%", display: "flex", justifyContent: "center", order: 1 };

// Its few words in both languages, so this client component needs no dictionary.
const TEXT = {
  en: { joined: "You’re on the list. We’ll email you when the beta opens.", email: "Email address", joining: "Joining…", join: "Get early access" },
  bn: { joined: "আপনি তালিকায় আছেন। বেটা চালু হলে আমরা আপনাকে ইমেইল করব।", email: "ইমেইল ঠিকানা", joining: "যোগ হচ্ছে…", join: "আর্লি অ্যাক্সেস নিন" },
};

export function SignupForm({ lang = "en" }: { lang?: Lang }) {
  const text = TEXT[lang];
  const [state, formAction, pending] = useActionState(joinWaitlistAction, INITIAL_STATE);

  // Without a database (e.g. a local preview) signups go out as a prefilled email.
  useEffect(() => {
    if (state.status !== "fallback") return;
    const subject = encodeURIComponent("Early access");
    const body = encodeURIComponent(`Sign me up for early access to Futels.\n\nMy email: ${state.email}`);
    window.location.href = `mailto:support@futels.tech?subject=${subject}&body=${body}`;
  }, [state]);

  if (state.status === "joined") {
    return (
      <p className="signup-done" role="status">
        <CheckIcon />
        {text.joined}
      </p>
    );
  }

  return (
    <form className="signup-row" action={formAction}>
      <input type="hidden" name="lang" value={lang} />
      <input
        type="email"
        name="email"
        className="signup-input"
        placeholder="you@studio.com"
        aria-label={text.email}
        autoComplete="email"
        required
      />
      <input type="text" name="company" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Turnstile theme="dark" appearance="interaction-only" style={CAPTCHA_STYLE} />
      <button type="submit" className="cta-btn" data-magnetic disabled={pending}>
        {pending ? text.joining : text.join}
        <ArrowRightIcon />
      </button>
      {state.status === "error" && (
        <p className="signup-error" role="alert">{state.message}</p>
      )}
    </form>
  );
}
