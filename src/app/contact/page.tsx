import { ContactForm } from "@/components/contact-form";
import { FacebookIcon, InstagramIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { isContactTopic } from "@/lib/contact-topics";
import { pageMetadata } from "@/lib/seo";
import { SOCIAL_LINKS } from "@/lib/social";
import "../marketing.css";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact",
  description:
    "Contact Futels Technology: start a website or app project, ask about a Futels product, or get help with your account.",
});

const SOCIAL_ICONS = { instagram: InstagramIcon, facebook: FacebookIcon };

const STEPS = [
  { title: "We read it", body: "A person at Futels reads every message. No bots, no ticket queue." },
  { title: "We ask what we need", body: "For a project, we may ask a few questions about what it should do and when you need it." },
  { title: "You get a clear answer", body: "For projects, a written quote with the cost and the time it takes, before any work starts." },
];

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const { topic } = await searchParams;
  const defaultTopic = isContactTopic(topic) ? topic : undefined;

  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <p className="eyebrow">Contact</p>
            <h1 className="legal-title">Talk to us.</h1>
            <p className="legal-intro">
              Need a website or app built, want to fix the one you have, or have a question about a Futels product?
              Tell us below and we&rsquo;ll get back to you ourselves.
            </p>
          </header>

          <div className="contact-layout">
            <section className="contact-card" aria-label="Send us a message">
              <ContactForm defaultTopic={defaultTopic} />
            </section>

            <aside className="contact-aside">
              <div className="contact-block">
                <h2>Email</h2>
                <p><a href="mailto:support@futels.tech">support@futels.tech</a></p>
                <p className="contact-muted">For projects, support and anything else.</p>
              </div>
              <div className="contact-block">
                <h2>Security</h2>
                <p className="contact-muted">
                  Found a security problem? See <a href="/trust#disclosure">how to report it</a>.
                </p>
              </div>
              <div className="contact-block">
                <h2>Where we are</h2>
                <p className="contact-muted">Futels Technology is based in Bangladesh and works with clients online.</p>
              </div>
              <div className="contact-block">
                <h2>Follow Futels</h2>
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

          <section className="fw-how" aria-labelledby="contact-next-title">
            <h2 id="contact-next-title" className="fw-section-title">What happens next</h2>
            <ol className="fw-steps contact-steps">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="fw-step-num" aria-hidden="true">{i + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
