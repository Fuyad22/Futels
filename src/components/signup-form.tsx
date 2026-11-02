"use client";

import { useActionState, useEffect } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { joinWaitlistAction, type WaitlistState } from "@/lib/actions";

const INITIAL_STATE: WaitlistState = { status: "idle" };

export function SignupForm() {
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
        You&rsquo;re on the list. We&rsquo;ll email you when the beta opens.
      </p>
    );
  }

  return (
    <form className="signup-row" action={formAction}>
      <input
        type="email"
        name="email"
        className="signup-input"
        placeholder="you@studio.com"
        aria-label="Email address"
        autoComplete="email"
        required
      />
      <input type="text" name="company" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button type="submit" className="cta-btn" data-magnetic disabled={pending}>
        {pending ? "Joining…" : "Get early access"}
        <ArrowRightIcon />
      </button>
      {state.status === "error" && (
        <p className="signup-error" role="alert">{state.message}</p>
      )}
    </form>
  );
}
