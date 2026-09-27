"use client";

import type { FormEvent } from "react";
import { ArrowRightIcon } from "@/components/icons";

export function SignupForm() {
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = (e.currentTarget.elements.namedItem("email") as HTMLInputElement).value;
    const subject = encodeURIComponent("Early access");
    const body = encodeURIComponent(`Sign me up for early access to Futels.\n\nMy email: ${email}`);
    window.location.href = `mailto:hello@futels.com?subject=${subject}&body=${body}`;
  }

  return (
    <form className="signup-row" onSubmit={handleSubmit}>
      <input type="email" name="email" className="signup-input" placeholder="you@studio.com" required />
      <button type="submit" className="cta-btn" data-magnetic>
        Get early access
        <ArrowRightIcon />
      </button>
    </form>
  );
}
