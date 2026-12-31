import { ContactForm } from "@/components/contact-form";
import { PageArt } from "@/components/page-art";
import { FacebookIcon, InstagramIcon, LinkedinIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/contact-topics";
import { href, translator, type Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import { SOCIAL_LINKS } from "@/lib/social";
import "@/app/marketing.css";
import "@/app/marketing-contact.css";

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon, linkedin: LinkedinIcon };

const STEPS = [
  { title: "We read it", body: "A person at Futels reads every message. No bots, no ticket queue." },
  { title: "We ask what we need", body: "For a project, we may ask a few questions about what it should do and when you need it." },
  { title: "You get a clear answer", body: "For projects, a written quote with the cost and the time it takes, before any work starts." },
];

/** The contact page, in Bangla (/contact) or English (/en/contact). */
export function ContactPage({ lang, defaultTopic, services = [], opening }: {
  lang: Lang;
  defaultTopic?: ContactTopic;
  services?: string[];
  /** The kind of business picked on /futels-developer, as the message's first line. */
  opening?: string;
}) {
  const t = translator(lang);
  // Services picked on /futels-web arrive as ?services=…: start the message with them.
  const defaultMessage = services.length ? `${t("I’m interested in:")} ${services.map((s) => t(s)).join(", ")}${lang === "bn" ? "।" : "."}\n\n` : opening && `${opening}\n\n`;
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <PageArt icon="contact" color="#e1512b" />
            <p className="eyebrow">{t("Contact")}</p>
            <h1 className="legal-title">{t("Talk to us.")}</h1>
            <p className="legal-intro">
              {t("Need custom software for your business, want your website fixed, or have a question about a Futels product? Write to us below. A real person will reply.")}
            </p>
          </header>

          <div className="contact-layout">
            <section className="contact-card" aria-label={t("Send us a message")}>
              <ContactForm
                defaultTopic={defaultTopic}
                defaultMessage={defaultMessage}
                lang={lang}
                labels={{
                  thanks: t("Thanks, your message is on its way."),
                  thanksBody: t("We read every message ourselves and will reply by email. You can also write to us at"),
                  name: t("Your name"),
                  email: t("Email"),
                  topic: t("What is it about?"),
                  chooseOne: t("Choose one"),
                  organization: t("Business or school"),
                  optional: t("(optional)"),
                  message: t("Message"),
                  messagePlaceholder: t("What do you need, and by when? Links to your current website or examples you like help too."),
                  sending: t("Sending…"),
                  send: t("Send message"),
                  privacyNote: t("We use your details only to reply. See our"),
                  privacyLink: t("privacy policy"),
                  privacyHref: href(lang, "/privacy"),
                  topics: Object.fromEntries(
                    Object.entries(CONTACT_TOPICS).map(([key, label]) => [key, t(label)])
                  ) as Record<ContactTopic, string>,
                }}
              />
            </section>

            <aside className="contact-aside">
              <div className="contact-block">
                <h2>{t("Email")}</h2>
                <p><a href="mailto:support@futels.tech">support@futels.tech</a></p>
                <p className="contact-muted">{t("For projects, support and anything else.")}</p>
              </div>
              <div className="contact-block">
                <h2>{t("Security")}</h2>
                <p className="contact-muted">
                  {t("Found a security problem? See")} <a href={href(lang, "/trust#disclosure")}>{t("how to report it")}</a>.
                </p>
              </div>
              <div className="contact-block">
                <h2>{t("Where we are")}</h2>
                <p className="contact-muted">{t("Futels Technology is based in Bangladesh and works with clients online.")}</p>
              </div>
              <div className="contact-block">
                <h2>{t("Follow Futels")}</h2>
                <ul className="contact-social">
                  {SOCIAL_LINKS.map((link) => {
                    const Icon = SOCIAL_ICONS[link.network];
                    return (
                      <li key={link.network}>
                        <a href={link.href} target="_blank" rel="noopener noreferrer">
                          <Icon /> {link.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          </div>

          <section className="fw-how" aria-labelledby="contact-next-title" {...later(620, 240)}>
            <h2 id="contact-next-title" className="fw-section-title">{t("What happens next")}</h2>
            <ol className="fw-steps contact-steps">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{t(String(i + 1))}</span>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.body)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
