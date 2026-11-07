"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { sendContactAction, type ContactState } from "@/lib/actions";
import type { ContactTopic } from "@/lib/contact-topics";
import type { Lang } from "@/lib/i18n-paths";

const INITIAL_STATE: ContactState = { status: "idle" };
const SUPPORT_EMAIL = "support@futels.tech";

/** The form's text, translated on the server (see components/pages/contact.tsx). */
export type ContactFormLabels = {
  thanks: string;
  thanksBody: string;
  name: string;
  email: string;
  topic: string;
  chooseOne: string;
  organization: string;
  optional: string;
  message: string;
  messagePlaceholder: string;
  sending: string;
  send: string;
  privacyNote: string;
  privacyLink: string;
  privacyHref: string;
  topics: Record<ContactTopic, string>;
};

export function ContactForm({ defaultTopic, lang, labels }: { defaultTopic?: ContactTopic; lang: Lang; labels: ContactFormLabels }) {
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
        <h2>{labels.thanks}</h2>
        <p>
          {labels.thanksBody}{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </div>
    );
  }

  const values = state.status === "error" ? state.values : undefined;

  return (
    <form key={state.status === "error" ? state.at : 0} className="contact-form" action={formAction}>
      <input type="hidden" name="lang" value={lang} />
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor="contact-name">{labels.name}</label>
          <input id="contact-name" name="name" type="text" autoComplete="name" required maxLength={100} defaultValue={values?.name} />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">{labels.email}</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@business.com" defaultValue={values?.email} />
        </div>
      </div>
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor="contact-topic">{labels.topic}</label>
          <select id="contact-topic" name="topic" required defaultValue={values?.topic || defaultTopic || ""}>
            <option value="" disabled>{labels.chooseOne}</option>
            {Object.entries(labels.topics).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="contact-field">
          <label htmlFor="contact-org">{labels.organization} <span className="contact-optional">{labels.optional}</span></label>
          <input id="contact-org" name="organization" type="text" autoComplete="organization" maxLength={150} defaultValue={values?.organization} />
        </div>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">{labels.message}</label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          required
          minLength={10}
          maxLength={5000}
          defaultValue={values?.message}
          placeholder={labels.messagePlaceholder}
        />
      </div>
      <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      {state.status === "error" && <p className="contact-error" role="alert">{state.message}</p>}

      <div className="contact-submit">
        <button type="submit" className="pill pill-dark pill-lg" disabled={pending}>
          {pending ? labels.sending : labels.send}
          <ArrowRightIcon />
        </button>
        <p className="contact-fine">
          {labels.privacyNote} <a href={labels.privacyHref}>{labels.privacyLink}</a>.
        </p>
      </div>
    </form>
  );
}
