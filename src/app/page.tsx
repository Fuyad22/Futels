import type { CSSProperties } from "react";
import Image from "next/image";
import { Wordmark } from "@/components/logo";
import { SignupForm } from "@/components/signup-form";
import { MarketingMotion } from "@/components/marketing-motion";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { SOCIAL_LINKS } from "@/lib/social";
import { Particles } from "@/components/particles";
import { PaymentCard } from "@/components/payment-card";
import { RiceLeaf } from "@/components/rice-leaf";
import { ArrowRightIcon, CapIcon, CardIcon, CheckIcon, CodeIcon, LeafIcon, ShieldIcon, SparkleIcon } from "@/components/icons";
import { FIRST_TOOL, PRODUCT_LINES, STATUS_LABEL, type Product } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";
import "./marketing.css";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ path: "/" });

const order = (n: number) => ({ "--d": n }) as CSSProperties;

const INTRO =
  "Futels builds small, focused software for the parts of running a business that still live in email threads and spreadsheets — client approvals, contract renewals, the follow‑up nobody has time for.".split(" ");

export default function HomePage() {
  return (
    <div className="futels-marketing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c") }}
      />
      <MarketingMotion />
      <SiteNav />

      <main id="top">
        {/* hero */}
        <section className="band band-light hero-sec">
          <Particles />
          <div className="wrap hero-center">
            <p className="hero-chip">
              <span className="live-dot" aria-hidden="true" />
              <span className="chip-studio">Software studio</span>
              <span className="chip-sep" aria-hidden="true" />
              Now building a client&#8209;approval tool
            </p>
            <h1 className="hero-title">
              <span className="line"><span>One sharp</span></span>{" "}
              <span className="line"><span>tool at a time.</span></span>
            </h1>
            <div className="hero-ctas">
              <a className="pill pill-dark pill-lg" href="#contact" data-magnetic>
                Get early access
                <ArrowRightIcon />
              </a>
              <a className="pill pill-soft pill-lg" href="#how" data-magnetic>See how it works</a>
            </div>
          </div>
        </section>

        {/* the problem: dark stage with floating blocks and the email thread */}
        <section className="stage-wrap" aria-label="Sound familiar?">
          <div className="band band-dark stage stage-problem" data-reveal data-parallax>
            <div className="grain" aria-hidden="true" />
            <div className="glow glow-warm glow-center" aria-hidden="true" />
            <div className="stage-blocks" aria-hidden="true">
              <div className="blk a" />
              <div className="blk b" />
              <div className="blk c" />
              <div className="blk d" />
              <div className="blk e" />
            </div>
            <div className="thread-card">
              <p className="thread-label mono">Sound familiar?</p>
              <div className="thread-line"><span className="thread-who">You</span>did the last round of edits go through ok?</div>
              <div className="thread-line"><span className="thread-who">Client</span>which version, Tuesday&rsquo;s or the new one?</div>
              <div className="thread-line"><span className="thread-who">You</span>also just checking, did the deposit come through?</div>
            </div>
          </div>
        </section>

        {/* what Futels does */}
        <section className="band band-light intro-sec" aria-label="What Futels does">
          <div className="wrap">
            <p className="big-statement">
              {INTRO.map((word, i) => (
                <span key={i} className="word" style={{ "--i": i } as CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* products: the first tool, then the product lines, store-style cards */}
        <section id="tools" className="band band-light tools-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Products</p>
              <h2>What Futels makes.</h2>
              <p className="section-sub">Client approvals ships first. The rest follow one at a time &mdash; each only when it&rsquo;s ready.</p>
            </div>

            <article className="tool-card tool-featured" data-reveal>
              <div className="tool-media" aria-hidden="true">
                <span className={`tool-chip chip-${FIRST_TOOL.status}`}>{STATUS_LABEL[FIRST_TOOL.status]}</span>
                <div className="tool-shot">
                  <div className="ts-from">From <b>Nakshi Studio</b></div>
                  <div className="ts-title">Brand identity, round 2</div>
                  <div className="ts-file" />
                  <div className="ts-btn">
                    <span className="ts-btn-a">Approve &amp; pay deposit</span>
                    <span className="ts-btn-b"><CheckIcon /> Approved</span>
                  </div>
                </div>
              </div>
              <div className="tool-body">
                <p className="tool-kicker mono">First tool</p>
                <h3 className="tool-name">{FIRST_TOOL.name}</h3>
                <p className="tool-desc">{FIRST_TOOL.description}</p>
                <p className="tool-meta">Pricing set at launch &middot; early access gets a preferential rate</p>
                <div className="tool-links">
                  <a className="tool-link" href={FIRST_TOOL.cta.href}>{FIRST_TOOL.cta.label} <ChevronRightIcon /></a>
                  <a className="tool-link" href="#how">How it works <ChevronRightIcon /></a>
                </div>
              </div>
            </article>

            <div className="tools-grid">
              {PRODUCT_LINES.map((product, i) => (
                <article key={product.key} id={product.href.split("#")[1]} className="tool-card" data-reveal style={order(i)}>
                  <div className="tool-media" aria-hidden="true">
                    <span className={`tool-chip chip-${product.status}`}>{STATUS_LABEL[product.status]}</span>
                    <ProductArt kind={product.key} />
                  </div>
                  <div className="tool-body">
                    <h3 className="tool-name">{product.name}</h3>
                    <p className="tool-desc">{product.description}</p>
                    <div className="tool-links">
                      <a className="tool-link" href={product.cta.href}>{product.cta.label} <ChevronRightIcon /></a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* how it works: product rows */}
        <section id="how" className="band band-light how-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">The product</p>
              <h2>How it works.</h2>
              <p className="section-sub">One link replaces the whole email thread. Here&rsquo;s the loop, live.</p>
            </div>

            <div className="rows">
              <article className="row" data-reveal>
                <div className="row-copy">
                  <span className="step-num mono">01</span>
                  <h3>Send it</h3>
                  <p>Attach the file, set the deposit, send a link. No account required on their end.</p>
                </div>
                <div className="row-card card-soft">
                  <div className="preview-frame demo demo-form">
                    <div className="pf-bar"><span /><span /><span /></div>
                    <div className="mini-form">
                      <div className="mini-title">New request</div>
                      <div className="mini-field"><label>Client name</label><div className="stub"><span className="type type-1">Meghna Traders</span></div></div>
                      <div className="mini-field"><label>Project title</label><div className="stub"><span className="type type-2">Brand identity, round 2</span></div></div>
                      <div className="mini-field" style={{ maxWidth: 90 }}><label>Deposit</label><div className="stub"><span className="type type-3">&#2547;15,000</span></div></div>
                      <span className="mini-submit">Send for approval</span>
                    </div>
                    <div className="demo-toast"><CheckIcon /> Link sent to Meghna Traders</div>
                  </div>
                </div>
              </article>

              <article className="row" data-reveal>
                <div className="row-copy">
                  <span className="step-num mono">02</span>
                  <h3>They approve</h3>
                  <p>One round of notes, then approve and pay the deposit &mdash; all from the link.</p>
                </div>
                <div className="row-card card-glow">
                  <div className="preview-frame mini-phone demo demo-phone">
                    <div className="pf-bar" style={{ margin: "0 -14px 12px", paddingLeft: 14 }}><span /><span /><span /></div>
                    <div className="mini-from">From <b>Nakshi Studio</b></div>
                    <div className="mini-proj">Brand identity, round 2</div>
                    <div className="mini-file" />
                    <div className="mini-notes"><span className="type type-4">Love it &mdash; ship it!</span></div>
                    <span className="mini-approve">
                      <span className="approve-a">Approve &amp; pay &#2547;15,000</span>
                      <span className="approve-b"><CheckIcon /> Approved &middot; &#2547;15,000 paid</span>
                    </span>
                  </div>
                </div>
              </article>

              <article className="row" data-reveal>
                <div className="row-copy">
                  <span className="step-num mono">03</span>
                  <h3>Stay on top of it</h3>
                  <p>Every request and its status, in one place &mdash; the dashboard updates the moment a client acts.</p>
                </div>
                <div className="row-card card-night">
                  <div className="preview-frame demo demo-dash">
                    <div className="pf-bar"><span /><span /><span /></div>
                    <div className="mini-dash">
                      <div className="mini-head">
                        <Wordmark size={11} />
                        <span className="mini-btn">+ New request</span>
                      </div>
                      <div className="mini-row row-live">
                        <div><div className="mini-client">Meghna Traders</div><div className="mini-project">Brand identity, round 2</div></div>
                        <span className="pill-swap">
                          <span className="mini-pill await">Awaiting client</span>
                          <span className="mini-pill ok">Approved</span>
                        </span>
                        <span className="mini-amt">&#2547;15,000</span>
                      </div>
                      <div className="mini-row">
                        <div><div className="mini-client">Nusrat Jahan</div><div className="mini-project">Logo concepts</div></div>
                        <span className="mini-pill ok">Approved</span>
                        <span className="mini-amt">&#2547;8,000</span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* approach */}
        <section id="approach" className="band band-light pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Approach</p>
              <h2>Great software is mostly what you <span className="accent">leave out.</span></h2>
            </div>
            <div className="principles">
              <div data-reveal style={order(0)}>
                <div className="principle-card">
                  <div className="p-illo p-narrow" aria-hidden="true"><span /><span /><span /><span /></div>
                  <div className="principle-word">Narrow.</div>
                  <p className="principle-copy">One problem per product. If the pitch needs a slide to explain what it does, it isn&rsquo;t narrow enough yet.</p>
                </div>
              </div>
              <div data-reveal style={order(1)}>
                <div className="principle-card">
                  <div className="p-illo p-ship" aria-hidden="true"><span className="track" /><span className="box" /><span className="flag" /></div>
                  <div className="principle-word">Ship.</div>
                  <p className="principle-copy">Small releases, real usage. The roadmap is whatever people actually ask for after using it &mdash; not what we guessed upfront.</p>
                </div>
              </div>
              <div data-reveal style={order(2)}>
                <div className="principle-card">
                  <div className="p-illo p-prune" aria-hidden="true"><span /><span className="cut" /><span /><span className="cut" /></div>
                  <div className="principle-word">Prune.</div>
                  <p className="principle-copy">Unused features come back out. Software should get simpler as it matures, not heavier.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* about: founders (hidden until real founder details are in FOUNDERS) */}
        {SHOW_ABOUT && (
          <section id="about" className="band band-light pad about-sec">
            <div className="wrap">
              <div className="section-head" data-reveal>
                <p className="eyebrow">Team</p>
                <h2>Who&rsquo;s building Futels.</h2>
                <p className="section-sub">Founder-led and built in Bangladesh, one sharp tool at a time.</p>
              </div>
              <div className={TEAM.length === 1 ? "founders is-solo" : "founders"}>
                {TEAM.map((member, i) => (
                  <article key={member.name} className="founder-card" data-reveal style={order(i)}>
                    <div className="member-photo">
                      {member.photo ? (
                        <Image
                          src={member.photo}
                          alt={`${member.name}, ${member.role} at Futels`}
                          fill
                          sizes="(max-width: 640px) 100vw, 300px"
                        />
                      ) : (
                        <span className="avatar-initials" aria-hidden="true">{initialsOf(member.name)}</span>
                      )}
                    </div>
                    <div className="member-body">
                      <h3 className="founder-name">{member.name}</h3>
                      <p className="founder-role mono">{member.role}</p>
                      {member.education && <p className="founder-edu">{member.education}</p>}
                      <p className="founder-bio">{member.bio}</p>
                      {member.links && (
                        <div className="founder-links">
                          {member.links.map((link) => (
                            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="founder-link">
                              {link.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* build log */}
        <section id="log" className="band band-light pad log-sec">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Progress</p>
              <h2>Build log.</h2>
            </div>
            <div className="log">
              <div className="log-entry" data-reveal style={order(0)}>
                <div className="log-date mono">2026&#8211;09</div>
                <div className="log-title">Studio founded</div>
                <div className="log-body">Started Futels. Spending the first weeks scoping the first tool &mdash; something to replace the email thread where clients approve work.</div>
              </div>
              <div className="log-entry" data-reveal style={order(1)}>
                <div className="log-date mono">2026&#8211;10</div>
                <div className="log-title">Product lineup set</div>
                <div className="log-body">Futels AI, Education, Developer, Agriculture and Security join the roadmap. Futels Developer takes client projects from today; client approvals still ships first.</div>
              </div>
              <div className="log-entry current" data-reveal style={order(2)}>
                <div className="log-date mono">2026&#8211;10</div>
                <div className="log-title">Accounts, and Futels Finance in development</div>
                <div className="log-body">Sign-up with email verification and two-factor security is built and opens with the beta. Work has started on Futels Finance, a payments platform for businesses to build on.</div>
              </div>
              <div className="log-entry upcoming" data-reveal style={order(3)}>
                <div className="log-date mono">Next</div>
                <div className="log-title">Closed beta</div>
                <div className="log-body">A small group of freelancers and agencies try the first version before anyone else.</div>
              </div>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="band band-light pad faq-sec">
          <div className="wrap faq-grid">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Questions</p>
              <h2>Before you ask.</h2>
            </div>
            <div className="faq-list">
              {FAQ.map((item, i) => (
                <div key={item.q} data-reveal style={order(i)}>
                  <details className="faq-item">
                    <summary>
                      {item.q}
                      <span className="faq-toggle" aria-hidden="true"><ChevronIcon /></span>
                    </summary>
                    <p className="faq-answer">{item.a}</p>
                  </details>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* contact: dark stage */}
        <section id="contact" className="stage-wrap">
          <div className="band band-dark stage stage-contact">
            <Particles tone="dark" />
            <div className="grain" aria-hidden="true" />
            <div className="wrap-narrow statement-wrap" data-reveal>
              <p className="eyebrow">Get in touch</p>
              <h2 className="contact-title">Let&rsquo;s build something narrow.</h2>
              <p className="contact-sub">
                Working in the same space, or want early access when the first tool ships? Leave your email &mdash; a real person reads every one.
              </p>
              <SignupForm />
              <p className="signup-note">We&rsquo;ll never share your email &mdash; no spam, just a note when the first tool ships. Or reach us directly at <a href="mailto:hello@futels.com">hello@futels.com</a>.</p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

// Team section. To add someone: put their photo in public/team/ (portrait or
// square, at least 800px wide) and add an entry below. One person gets a wide
// side-by-side card; two or more share a grid. SHOW_ABOUT hides the whole section
// (remove the "/#about" Team links from the nav and footer too if you hide it).
const SHOW_ABOUT = true;

type TeamMember = {
  name: string;
  role: string;
  education?: string;
  bio: string;
  photo?: string;
  links?: { label: string; href: string }[];
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

const TEAM: TeamMember[] = [
  {
    name: "Fuyad Hassan",
    role: "Founder & CEO",
    education: "BSc in Software Engineering, Metropolitan University, Bangladesh",
    bio: "Founded Futels Technology to build small, sharp software for the way businesses actually work, starting with client approvals and payments. A full-stack and machine-learning developer who builds every Futels product from design to deployment.",
    photo: "/team/fuyad-hassan.jpg",
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/fuyad-hassan/" },
      { label: "GitHub", href: "https://github.com/Fuyad22" },
      { label: "Portfolio", href: "https://fuyad22.github.io/fuyad/" },
    ],
  },
];

const FAQ = [
  {
    q: "How is this different from DocuSign or HelloSign?",
    a: "Those are built for signing any document. Futels is built for one specific loop: send the work, get one round of notes, get approved, get the deposit — the exact back-and-forth freelancers run on every project, not a general e‑sign tool.",
  },
  {
    q: "Do my clients need to create an account?",
    a: "No. They open a link, leave their notes, and approve. Nothing to sign up for on their end — that friction is exactly what this replaces.",
  },
  {
    q: "Is the deposit payment handled safely?",
    a: "Payments run through Stripe directly — Futels never sees or stores card details.",
  },
  {
    q: "What does it cost?",
    a: "Not set yet. Early access users get a say in that and a preferential rate once it is.",
  },
  {
    q: "Can Futels build something custom for me?",
    a: "Yes. Through Futels Developer we take on a small number of website, web app and mobile app projects. Email hello@futels.com with what you need and a rough timeline.",
  },
  {
    q: "When does it launch?",
    a: "No fixed date — see the build log above. A small closed beta comes first; early access signups hear about it before anyone else.",
  },
];

function ChevronIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" width="16" height="16" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" width="16" height="16" aria-hidden="true">
      <path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Small illustrations for the product-line cards (decorative; the card text carries the meaning).
function ProductArt({ kind }: { kind: Product["key"] }) {
  if (kind === "finance") {
    return (
      <div className="art art-fin">
        <div className="fin-stage">
          <PaymentCard />
          <div className="fin-receipt">
            <div className="fin-row">
              <span className="fin-label">Payment</span>
              <span className="fin-status">
                <span className="fin-pending">Processing</span>
                <span className="fin-done"><CheckIcon /> Succeeded</span>
              </span>
            </div>
            <div className="fin-amount">&#2547; 4,500.00</div>
            <div className="fin-methods">
              <span><CardIcon /> Card</span>
              <span>Mobile wallet</span>
            </div>
          </div>
        </div>
        <div className="fin-flow">
          <span className="fin-wire"><span className="fin-pulse" /></span>
          <code className="fin-api">POST /v1/payments</code>
        </div>
      </div>
    );
  }
  if (kind === "ai") {
    return (
      <div className="art art-ai">
        <div className="art-thread">
          <span /><span /><span />
        </div>
        <span className="art-spark"><SparkleIcon /></span>
        <div className="art-list">
          <span className="art-item"><CheckIcon /> Bigger logo</span>
          <span className="art-item"><CheckIcon /> Navy, not blue</span>
          <span className="art-item"><CheckIcon /> Send Friday</span>
        </div>
      </div>
    );
  }
  if (kind === "education") {
    return (
      <div className="art art-edu">
        <span className="edu-card"><CapIcon /> Online degrees</span>
        <span className="edu-card"><SparkleIcon /> Courses</span>
        <span className="edu-card"><CheckIcon /> Schools</span>
      </div>
    );
  }
  if (kind === "agriculture") {
    return (
      <div className="art art-agri">
        <RiceLeaf />
        <div className="agri-chips">
          <span className="agri-chip agri-found"><LeafIcon /> 3 spots of leaf blast</span>
          <span className="agri-chip">Weather &middot; Prices &middot; Advice</span>
        </div>
      </div>
    );
  }
  if (kind === "security") {
    return (
      <div className="art art-sec">
        <span className="sec-shield"><ShieldIcon /></span>
        <div className="art-list sec-list">
          <span className="art-item"><CheckIcon /> HTTPS everywhere</span>
          <span className="art-item"><CheckIcon /> Logins locked down</span>
          <span className="art-item"><CheckIcon /> Headers hardened</span>
        </div>
      </div>
    );
  }
  return (
    <div className="art art-dev">
      <div className="pf-bar"><span /><span /><span /></div>
      <code className="dev-code">
        <span><i className="c-key">const</i> app = <i className="c-fn">build</i>(idea)</span>
        <span><i className="c-fn">test</i>(app)</span>
        <span><i className="c-fn">ship</i>(app)<b className="dev-caret" /></span>
      </code>
      <span className="dev-ok"><CodeIcon /> Deployed</span>
    </div>
  );
}

function organizationJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Futels",
    alternateName: "Futels: Future Intelligence Tools",
    url,
    logo: `${url}/icons/futels-512.png`,
    email: "hello@futels.com",
    sameAs: SOCIAL_LINKS.map((link) => link.href),
    founder: {
      "@type": "Person",
      name: "Fuyad Hassan",
      jobTitle: "Founder & CEO",
      sameAs: ["https://www.linkedin.com/in/fuyad-hassan/", "https://github.com/Fuyad22"],
    },
    description:
      "Futels is a software studio making small, sharp software one product at a time, from client approvals to payments, AI, education, agriculture and security.",
  };
}
