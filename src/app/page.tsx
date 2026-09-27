import type { CSSProperties } from "react";
import { Wordmark } from "@/components/logo";
import { SignupForm } from "@/components/signup-form";
import { MarketingMotion } from "@/components/marketing-motion";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import "./marketing.css";

const order = (n: number) => ({ "--d": n }) as CSSProperties;

const STATEMENT = "Great software is mostly what you leave out.".split(" ");

export default function HomePage() {
  return (
    <div className="futels-marketing">
      <MarketingMotion />

      <header className="site">
        <div className="nav-shell">
          <a className="brand" href="#top" aria-label="Futels home">
            <Wordmark size={19} />
          </a>
          <nav className="nav-right" aria-label="Primary">
            <ul className="nav-links">
              <li><a href="#how">How it works</a></li>
              <li><a href="#log">Build log</a></li>
              <li><a href="#approach">Approach</a></li>
              <li><a href="#faq">FAQ</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
            <a className="nav-cta" href="#contact">Early access</a>
          </nav>
          <span className="nav-progress" aria-hidden="true" />
        </div>
      </header>

      <main id="top">
        <section className="band band-light">
          <div className="wrap hero-grid hero">
            <div className="hero-copy">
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
              <p className="lead">
                Futels builds small, focused software for the parts of running a business that
                still live in email threads and spreadsheets &mdash; client approvals, contract
                renewals, the follow&#8209;up nobody has time for.
              </p>
              <div className="hero-ctas">
                <a className="btn btn-dark" href="#contact">
                  Get early access
                  <ArrowRightIcon />
                </a>
                <a className="btn btn-line" href="#how">See how it works</a>
              </div>
            </div>

            <div className="hero-art">
              <div className="blocks" aria-hidden="true">
                <div className="blk d" />
                <div className="blk a" />
                <div className="blk b" />
                <div className="blk c" />
              </div>
              <div className="thread-card">
                <p className="thread-label mono">Sound familiar?</p>
                <div className="thread-line"><span className="thread-who">You</span>did the last round of edits go through ok?</div>
                <div className="thread-line"><span className="thread-who">Client</span>which version, Tuesday&rsquo;s or the new one?</div>
                <div className="thread-line"><span className="thread-who">You</span>also just checking, did the deposit come through?</div>
              </div>
            </div>
          </div>
        </section>

        <section className="band band-dark pad">
          <div className="grain" aria-hidden="true" />
          <div className="glow glow-warm glow-center" aria-hidden="true" />
          <div className="wrap-narrow statement-wrap">
            <p className="eyebrow">Our take</p>
            <p className="statement">
              {STATEMENT.map((word, i) => (
                <span
                  key={i}
                  className={i >= STATEMENT.length - 2 ? "word word-accent" : "word"}
                  style={{ "--i": i } as CSSProperties}
                >
                  {word}{" "}
                </span>
              ))}
            </p>
          </div>
        </section>

        <section id="how" className="band band-alt pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">The product</p>
              <h2>How it works</h2>
              <p className="section-sub">One link replaces the whole email thread. Here&rsquo;s the loop, live.</p>
            </div>
            <div className="how-grid">
              <div className="how-step" data-reveal style={order(0)}>
                <div className="step-num mono">01</div>
                <h3>Send it</h3>
                <p>Attach the file, set the deposit, send a link. No account required on their end.</p>
                <div className="preview-frame demo">
                  <div className="pf-bar"><span /><span /><span /></div>
                  <div className="mini-form">
                    <div className="mini-title">New request</div>
                    <div className="mini-field"><label>Client name</label><div className="stub"><span className="type type-1">Marlowe &amp; Finch</span></div></div>
                    <div className="mini-field"><label>Project title</label><div className="stub"><span className="type type-2">Brand identity, round 2</span></div></div>
                    <div className="mini-field" style={{ maxWidth: 90 }}><label>Deposit</label><div className="stub"><span className="type type-3">$450</span></div></div>
                    <span className="mini-submit">Send for approval</span>
                  </div>
                  <div className="demo-toast"><CheckIcon /> Link sent to Marlowe &amp; Finch</div>
                </div>
              </div>
              <div className="how-step" data-reveal style={order(1)}>
                <div className="step-num mono">02</div>
                <h3>They approve</h3>
                <p>One round of notes, then approve and pay the deposit &mdash; all from the link.</p>
                <div className="mini-phone-wrap">
                  <div className="preview-frame mini-phone demo">
                    <div className="pf-bar" style={{ margin: "0 -14px 12px", paddingLeft: 14 }}><span /><span /><span /></div>
                    <div className="mini-from">From <b>Hollis Studio</b></div>
                    <div className="mini-proj">Brand identity, round 2</div>
                    <div className="mini-file" />
                    <div className="mini-notes"><span className="type type-4">Love it &mdash; ship it!</span></div>
                    <span className="mini-approve">
                      <span className="approve-a">Approve &amp; pay deposit &mdash; $450</span>
                      <span className="approve-b"><CheckIcon /> Approved &middot; $450 paid</span>
                    </span>
                  </div>
                </div>
              </div>
              <div className="how-step" data-reveal style={order(2)}>
                <div className="step-num mono">03</div>
                <h3>Stay on top of it</h3>
                <p>Every request and its status, in one place.</p>
                <div className="preview-frame demo">
                  <div className="pf-bar"><span /><span /><span /></div>
                  <div className="mini-dash">
                    <div className="mini-head">
                      <Wordmark size={11} />
                      <span className="mini-btn">+ New request</span>
                    </div>
                    <div className="mini-row row-live">
                      <div><div className="mini-client">Marlowe &amp; Finch</div><div className="mini-project">Brand identity, round 2</div></div>
                      <span className="pill-swap">
                        <span className="mini-pill await">Awaiting client</span>
                        <span className="mini-pill ok">Approved</span>
                      </span>
                      <span className="mini-amt">$450</span>
                    </div>
                    <div className="mini-row">
                      <div><div className="mini-client">Petra Voss</div><div className="mini-project">Logo concepts</div></div>
                      <span className="mini-pill ok">Approved</span>
                      <span className="mini-amt">$300</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="log" className="band band-light pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Progress</p>
              <h2>Build log</h2>
            </div>
            <div className="log">
              <div className="log-entry current" data-reveal style={order(0)}>
                <div className="log-date mono">2026&#8211;09</div>
                <div className="log-title">Studio founded</div>
                <div className="log-body">Started Futels. Spending the first weeks scoping the first tool &mdash; something to replace the email thread where clients approve work.</div>
              </div>
              <div className="log-entry upcoming" data-reveal style={order(1)}>
                <div className="log-date mono">Next</div>
                <div className="log-title">Closed beta</div>
                <div className="log-body">A small group of freelancers and agencies try the first version before anyone else.</div>
              </div>
            </div>
          </div>
        </section>

        <section id="approach" className="band band-alt pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Approach</p>
              <h2>How we build</h2>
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

        <section id="faq" className="band band-light pad">
          <div className="wrap">
            <div className="section-head" data-reveal>
              <p className="eyebrow">Questions</p>
              <h2>Before you ask</h2>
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

        <section id="contact" className="band band-dark pad">
          <div className="grain" aria-hidden="true" />
          <div className="glow glow-cool glow-center" aria-hidden="true" />
          <div className="wrap-narrow statement-wrap" data-reveal>
            <p className="eyebrow">Get in touch</p>
            <h2 className="contact-title">Let&rsquo;s build something narrow.</h2>
            <p className="contact-sub">
              Working in the same space, or want early access when the first tool ships? Leave your email &mdash; a real person reads every one.
            </p>
            <SignupForm />
            <p className="signup-note">We&rsquo;ll never share your email &mdash; no spam, just a note when the first tool ships. Or reach us directly at <a href="mailto:hello@futels.com">hello@futels.com</a>.</p>
          </div>
        </section>
      </main>

      <footer className="site band band-light">
        <div className="wrap foot-row">
          <div className="foot-brand">
            <Wordmark size={15} />
          </div>
          <ul className="foot-links">
            <li><a href="#how">How it works</a></li>
            <li><a href="#log">Build log</a></li>
            <li><a href="#approach">Approach</a></li>
            <li><a href="#faq">FAQ</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
          <span className="foot-meta mono">&copy; 2026 Futels &middot; v0.1</span>
        </div>
        <div className="wrap foot-giant" aria-hidden="true" data-reveal>
          <Wordmark size="clamp(76px, 20vw, 272px)" />
        </div>
      </footer>
    </div>
  );
}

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
    q: "When does it launch?",
    a: "No fixed date — see the build log above. A small closed beta comes first; early access signups hear about it before anyone else.",
  },
];

function ChevronIcon() {
  return (
    <svg className="faq-chevron" viewBox="0 0 20 20" fill="none" width="16" height="16" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
