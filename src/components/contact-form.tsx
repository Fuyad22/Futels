"use client";

import { useActionState, useEffect, useRef, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { sendContactAction, type ContactState } from "@/lib/actions";
import { CONTACT_TOPICS, FORMSPREE_ENDPOINT, isContactTopic, type ContactTopic } from "@/lib/contact-topics";
import type { Lang } from "@/lib/i18n-paths";
import { Turnstile } from "@/components/turnstile";

const INITIAL_STATE: ContactState = { status: "idle" };
const SUPPORT_EMAIL = "support@futels.tech";
const noSubscribe = () => () => {};

/** Sends the message to Formspree from the visitor's browser. Fire and forget: the server
 * action still saves and emails it, so a Formspree hiccup never loses a message. It is sent only
 * after the server accepted the message, so the person check and the bot trap apply to it too. */
function sendToFormspree(data: FormData) {
  const get = (key: string) => String(data.get(key) ?? "").trim();
  if (get("website")) return; // the hidden bot trap was filled in
  const topic = get("topic");
  const about = isContactTopic(topic) ? CONTACT_TOPICS[topic] : topic;
  const name = get("name");
  // Plain form fields (not JSON) keep this a "simple" request: no CORS preflight, so it
  // still goes through if the visitor leaves the page right after pressing Send.
  const body = new FormData();
  body.set("name", name);
  body.set("email", get("email"));
  body.set("about", about);
  if (get("organization")) body.set("business", get("organization"));
  body.set("message", get("message"));
  body.set("page", window.location.href);
  body.set("_subject", `futels.com: ${about} (${name})`);
  fetch(FORMSPREE_ENDPOINT, { method: "POST", body, headers: { Accept: "application/json" }, keepalive: true }).catch(() => {});
}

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

export function ContactForm({ defaultTopic, defaultMessage, lang, labels }: { defaultTopic?: ContactTopic; defaultMessage?: string; lang: Lang; labels: ContactFormLabels }) {
  const [state, formAction, pending] = useActionState(sendContactAction, INITIAL_STATE);
  // True once the page's JavaScript runs: the browser then sends the Formspree copy itself and
  // tells the server not to (without JavaScript, the server sends it instead).
  const browserSends = useSyncExternalStore(noSubscribe, () => true, () => false);
  const doneRef = useRef<HTMLDivElement>(null);
  // What was sent, kept until the server answers; forwarded to Formspree only if it was accepted.
  const submittedRef = useRef<FormData | null>(null);

  // Nowhere to deliver the message (e.g. a local preview): open it as a prefilled email.
  useEffect(() => {
    if (state.status !== "fallback") return;
    const subject = encodeURIComponent(state.subject);
    const body = encodeURIComponent(state.body);
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  }, [state]);

  // Accepted by the server ("sent", or "fallback" when it couldn't store or email it): forward the copy.
  // A refused message (bot trap, person check, mistakes in the form) is never forwarded.
  useEffect(() => {
    if (state.status !== "sent" && state.status !== "fallback") return;
    if (state.status === "sent") doneRef.current?.focus();
    if (submittedRef.current) sendToFormspree(submittedRef.current);
    submittedRef.current = null;
  }, [state]);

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
    <form
      key={state.status === "error" ? state.at : 0}
      className="contact-form"
      action={formAction}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        submittedRef.current = new FormData(event.currentTarget);
      }}
    >
      <input type="hidden" name="lang" value={lang} />
      {browserSends && <input type="hidden" name="formspree" value="browser" />}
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
          defaultValue={values?.message ?? defaultMessage}
          placeholder={labels.messagePlaceholder}
        />
      </div>
      <input type="text" name="website" className="signup-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      <Turnstile appearance="interaction-only" />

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
