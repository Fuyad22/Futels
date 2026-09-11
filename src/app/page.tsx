import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { SignupForm } from "@/components/signup-form";
import "./marketing.css";

export default function HomePage() {
  return (
    <div className="futels-marketing">
      <header className="site">
        <div className="wrap">
          <a className="brand" href="#top">
            <Wordmark size={19} />
          </a>
          <ul className="nav-links">
            <li><a href="#how">How it works</a></li>
            <li><a href="#log">Build log</a></li>
            <li><a href="#approach">Approach</a></li>
            <li><a href="#faq">FAQ</a></li>
            <li><a href="#contact">Contact</a></li>
            <li><Link href="/approvals" className="nav-dashboard">Dashboard</Link></li>
          </ul>
        </div>
      </header>

      <main id="top">
        <section className="band band-light">
          <div className="wrap hero-grid hero">
            <div>
              <p className="eyebrow" style={{ color: "var(--accent)" }}>Software studio</p>
              <h1>One sharp<br />tool at a time.</h1>
              <p className="lead">
                Futels builds small, focused software for the parts of running a business that
                still live in email threads and spreadsheets &mdash; client approvals, contract
                renewals, the follow&#8209;up nobody has time for.
              </p>
              <div className="thread-snippet">
                <div className="thread-line"><span className="thread-who">You</span>&mdash; did the last round of edits go through ok?</div>
                <div className="thread-line"><span className="thread-who">Client</span>&mdash; which version, Tuesday&rsquo;s or the new one?</div>
                <div className="thread-line"><span className="thread-who">You</span>&mdash; also just checking, did the deposit come through?</div>
              </div>
              <div className="pill"><span className="dot" />Currently building: <b>a client&#8209;approval tool</b></div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="blk d" />
              <div className="blk a" />
              <div className="blk b" />
              <div className="blk c" />
            </div>
          </div>
        </section>

        <section className="band band-dark pad">
          <div className="grain" aria-hidden="true" />
          <div className="glow glow-warm glow-center" aria-hidden="true" />
          <div className="wrap-narrow statement-wrap">
            <p className="eyebrow">Our take</p>
            <p className="statement">Great software is mostly what you leave out.</p>
          </div>
        </section>

        <section id="how" className="band band-alt pad">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">The product</p>
              <h2>How it works</h2>
            </div>
            <div className="how-grid">
              <div className="how-step">
                <div className="step-num mono">01</div>
                <h3>Send it</h3>
                <p>Attach the file, set the deposit, send a link. No account required on their end.</p>
                <div className="preview-frame">
                  <div className="pf-bar"><span /><span /><span /></div>
                  <div className="mini-form">
                    <div className="mini-title">New request</div>
                    <div className="mini-field"><label>Client name</label><div className="stub" /></div>
                    <div className="mini-field"><label>Project title</label><div className="stub" /></div>
                    <div className="mini-field" style={{ maxWidth: 90 }}><label>Deposit</label><div className="stub" /></div>
                    <span className="mini-submit">Send for approval</span>
                  </div>
                </div>
              </div>
              <div className="how-step">
                <div className="step-num mono">02</div>
                <h3>They approve</h3>
                <p>One round of notes, then approve and pay the deposit &mdash; all from the link.</p>
                <div className="mini-phone-wrap">
                  <div className="preview-frame mini-phone">
                    <div className="pf-bar" style={{ margin: "0 -14px 12px", paddingLeft: 14 }}><span /><span /><span /></div>
                    <div className="mini-from">From <b>Hollis Studio</b></div>
                    <div className="mini-proj">Brand identity, round 2</div>
                    <div className="mini-file" />
                    <div className="mini-notes" />
                    <span className="mini-approve">Approve &amp; pay deposit &mdash; $450</span>
                  </div>
                </div>
              </div>
              <div className="how-step">
                <div className="step-num mono">03</div>
                <h3>Stay on top of it</h3>
                <p>Every request and its status, in one place.</p>
                <div className="preview-frame">
                  <div className="pf-bar"><span /><span /><span /></div>
                  <div className="mini-dash">
                    <div className="mini-head">
                      <Wordmark size={11} />
                      <span className="mini-btn">+ New request</span>
                    </div>
                    <div className="mini-row">
                      <div><div className="mini-client">Marlowe &amp; Finch</div><div className="mini-project">Brand identity, round 2</div></div>
                      <span className="mini-pill await">Awaiting client</span>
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
            <div className="section-head">
              <p className="eyebrow">Progress</p>
              <h2>Build log</h2>
            </div>
            <div className="log">
              <div className="log-entry">
                <div className="log-date mono">2026&#8211;09</div>
                <div className="log-title">Studio founded</div>
                <div className="log-body">Started Futels. Spending the first weeks scoping the first tool &mdash; something to replace the email thread where clients approve work.</div>
              </div>
              <div className="log-entry upcoming">
                <div className="log-date mono">Next</div>
                <div className="log-title">Closed beta</div>
                <div className="log-body">A small group of freelancers and agencies try the first version before anyone else.</div>
              </div>
            </div>
          </div>
        </section>

        <section id="approach" className="band band-alt pad">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Approach</p>
              <h2>How we build</h2>
            </div>
            <div className="principles">
              <div>
                <div className="principle-word">Narrow.</div>
                <p className="principle-copy">One problem per product. If the pitch needs a slide to explain what it does, it isn&rsquo;t narrow enough yet.</p>
              </div>
              <div>
                <div className="principle-word">Ship.</div>
                <p className="principle-copy">Small releases, real usage. The roadmap is whatever people actually ask for after using it &mdash; not what we guessed upfront.</p>
              </div>
              <div>
                <div className="principle-word">Prune.</div>
                <p className="principle-copy">Unused features come back out. Software should get simpler as it matures, not heavier.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="band band-light pad">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Questions</p>
              <h2>Before you ask</h2>
            </div>
            <div className="faq-list">
              <details className="faq-item">
                <summary>
                  How is this different from DocuSign or HelloSign?
                  <ChevronIcon />
                </summary>
                <p className="faq-answer">Those are built for signing any document. Futels is built for one specific loop: send the work, get one round of notes, get approved, get the deposit &mdash; the exact back-and-forth freelancers run on every project, not a general e&#8209;sign tool.</p>
              </details>
              <details className="faq-item">
                <summary>
                  Do my clients need to create an account?
                  <ChevronIcon />
                </summary>
                <p className="faq-answer">No. They open a link, leave their notes, and approve. Nothing to sign up for on their end &mdash; that friction is exactly what this replaces.</p>
              </details>
              <details className="faq-item">
                <summary>
                  Is the deposit payment handled safely?
                  <ChevronIcon />
                </summary>
                <p className="faq-answer">Payments run through Stripe directly &mdash; Futels never sees or stores card details.</p>
              </details>
              <details className="faq-item">
                <summary>
                  What does it cost?
                  <ChevronIcon />
                </summary>
                <p className="faq-answer">Not set yet. Early access users get a say in that and a preferential rate once it is.</p>
              </details>
              <details className="faq-item">
                <summary>
                  When does it launch?
                  <ChevronIcon />
                </summary>
                <p className="faq-answer">No fixed date &mdash; see the build log above. A small closed beta comes first; early access signups hear about it before anyone else.</p>
              </details>
            </div>
          </div>
        </section>

        <section id="contact" className="band band-dark pad">
          <div className="grain" aria-hidden="true" />
          <div className="glow glow-cool glow-center" aria-hidden="true" />
          <div className="wrap-narrow statement-wrap">
            <p className="eyebrow">Get in touch</p>
            <h2 style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)", letterSpacing: "-0.02em" }}>Let&rsquo;s build something narrow.</h2>
            <p style={{ color: "var(--muted)", fontSize: "1.05rem", maxWidth: "46ch", margin: "20px auto 0" }}>
              Working in the same space, or want early access when the first tool ships? Leave your email &mdash; a real person reads every one.
            </p>
            <SignupForm />
            <p className="signup-note">We&rsquo;ll never share your email &mdash; no spam, just a note when the first tool ships. Or reach us directly at <a href="mailto:hello@futels.com">hello@futels.com</a>.</p>
          </div>
        </section>
      </main>

      <footer className="site band band-light">
        <div className="wrap">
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
      </footer>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg className="faq-chevron" viewBox="0 0 20 20" fill="none" width="18" height="18" aria-hidden="true">
      <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
