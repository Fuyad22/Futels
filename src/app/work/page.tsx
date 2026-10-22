import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { pageMetadata } from "@/lib/seo";
import { PORTFOLIO_URL, WORK, type WorkProject } from "@/lib/work";
import "../marketing.css";

export const metadata = pageMetadata({
  path: "/work",
  title: "Work",
  description:
    "Apps, websites and machine-learning projects built by Futels' founder: a campus app, a live bus tracker, NLP tools and more.",
});

function ProjectCard({ project }: { project: WorkProject }) {
  return (
    <article id={project.slug} className={`work-card${project.featured ? " work-featured" : ""}`}>
      <div className="work-top">
        <p className="work-kind">{project.kind}</p>
        <span className={`work-status work-status-${project.status.toLowerCase()}`}>{project.status}</span>
      </div>
      <h2 className="work-name">{project.name}</h2>
      <p className="work-summary">{project.summary}</p>
      {project.highlights && (
        <ul className="work-highlights">
          {project.highlights.map((h) => <li key={h}>{h}</li>)}
        </ul>
      )}
      <ul className="work-stack" aria-label="Built with">
        {project.stack.map((s) => <li key={s}>{s}</li>)}
      </ul>
      <div className="work-links">
        {project.links.map((link) => (
          <a key={link.href} className="tool-link" href={link.href} target="_blank" rel="noopener noreferrer">
            {link.label} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </article>
  );
}

export default function WorkPage() {
  const featured = WORK.filter((p) => p.featured);
  const rest = WORK.filter((p) => !p.featured);
  return (
    <div className="futels-marketing">
      <SiteNav />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <p className="eyebrow">Work</p>
            <h1 className="legal-title">Things we&rsquo;ve built.</h1>
            <p className="legal-intro">
              Futels is new, so this is the work its founder, Fuyad Hassan, built before Futels: campus apps that are
              in use, and machine-learning projects from university. Client projects will appear here as they ship, with
              each client&rsquo;s permission.
            </p>
          </header>

          <div className="work-grid work-grid-featured">
            {featured.map((p) => <ProjectCard key={p.slug} project={p} />)}
          </div>
          <div className="work-grid">
            {rest.map((p) => <ProjectCard key={p.slug} project={p} />)}
          </div>

          <p className="work-more">
            More, including earlier coursework, on the <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">founder&rsquo;s portfolio</a>.
          </p>

          <section className="work-cta" aria-labelledby="work-cta-title">
            <h2 id="work-cta-title">Need a website or an app?</h2>
            <p>Futels Developer builds websites, web apps and mobile apps for businesses. Tell us what you need and we&rsquo;ll tell you the cost and how long it takes.</p>
            <a className="pill pill-dark pill-lg" href={PROJECT_INQUIRY_HREF}>Start a project</a>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
