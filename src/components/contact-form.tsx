"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { sendContactAction, type ContactState } from "@/lib/actions";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/contact-topics";

const INITIAL_STATE: ContactState = { status: "idle" };
const SUPPORT_EMAIL = "support@futels.tech";

export function ContactForm({ defaultTopic }: { defaultTopic?: ContactTopic }) {
  const [state, formAction, pending] = useActionState(sendContactAction, INITIAL_STATE);
  const doneRef = useRef<HTMLDivElement>(null);

  // Nowhere to deliver the message (e.g. a local preview): open it as a prefilled email.
  useEffect(() => {
    if (state.status !== "fallback") return;
    const subject = encodeURIComponent(state.subject);
    const body = encodeURIComponent(state.body);
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  }, [state]);

  useEffect(() => {
    if (state.status === "sent") doneRef.current?.focus();
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div ref={doneRef} className="contact-done" role="status" tabIndex={-1}>
        <span className="contact-done-icon" aria-hidden="true"><CheckIcon /></span>
        <h2>Thanks, your message is on its way.</h2>
        <p>
          We read every message ourselves and will reply by email. You can also write to us at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </div>
    );
  }

  const values = state.status === "error" ? state.values : undefined;

  return (
    <form key={state.status === "error" ? state.at : 0} className="contact-form" action={formAction}>
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor="contact-name">Your name</label>
          <input id="contact-name" name="name" type="text" autoComplete="name" required maxLength={100} defaultValue={values?.name} />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@business.com" defaultValue={values?.email} />
        </div>
      </div>
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor="contact-topic">What is it about?</label>
          <select id="contact-topic" name="topic" required defaultValue={values?.topic || defaultTopic || ""}>
            <option value="" disabled>Choose one</option>
            {Object.entries(CONTACT_TOPICS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="contact-field">
          <label htmlFor="contact-org">Business or school <span className="contact-optional">(optional)</span></label>
          <input id="contact-org" name="organization" type="text" autoComplete="organization" maxLength={150} defaultValue={values?.organization} />
        </div>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          required
          minLength={10}
          maxLength={5000}
          defaultValue={values?.message}
          placeholder="What do you need, and by when? Links to your current website or examples you like help too."
        />
      </div>
      <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      {state.status === "error" && <p className="contact-error" role="alert">{state.message}</p>}

      <div className="contact-submit">
        <button type="submit" className="pill pill-dark pill-lg" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
          <ArrowRightIcon />
        </button>
        <p className="contact-fine">
          We use your details only to reply. See our <a href="/privacy">privacy policy</a>.
        </p>
      </div>
    </form>
  );
}
