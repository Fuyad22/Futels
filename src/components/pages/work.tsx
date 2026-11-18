import { SiteFooter } from "@/components/site-footer";
import { PageArt } from "@/components/page-art";
import { SiteNav } from "@/components/site-nav";
import { href, translator, type Lang } from "@/lib/i18n";
import { PROJECT_INQUIRY_HREF } from "@/lib/products";
import { PORTFOLIO_URL, WORK, type WorkProject } from "@/lib/work";
import "@/app/marketing.css";
import "@/app/marketing-work.css";

function ProjectCard({ project, lang }: { project: WorkProject; lang: Lang }) {
  const t = translator(lang);
  return (
    <article id={project.slug} className={`work-card${project.featured ? " work-featured" : ""}`}>
      <div className="work-top">
        <p className="work-kind">{t(project.kind)}</p>
        <span className={`work-status work-status-${project.status.toLowerCase()}`}>{t(project.status)}</span>
      </div>
      <h2 className="work-name">{project.name}</h2>
      <p className="work-summary">{t(project.summary)}</p>
      {project.highlights && (
        <ul className="work-highlights">
          {project.highlights.map((h) => <li key={h}>{t(h)}</li>)}
        </ul>
      )}
      <ul className="work-stack" aria-label={t("Built with")}>
        {project.stack.map((s) => <li key={s}>{t(s)}</li>)}
      </ul>
      <div className="work-links">
        {/* The first link covers the whole card (card-link), so a click anywhere on the card opens it. */}
        {project.links.map((link, i) => (
          <a key={link.href} className={i === 0 ? "tool-link card-link" : "tool-link"} href={link.href} target="_blank" rel="noopener noreferrer">
            {t(link.label)} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </article>
  );
}

/** Past work, in Bangla (/work) or English (/en/work). */
export function WorkPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const featured = WORK.filter((p) => p.featured);
  const rest = WORK.filter((p) => !p.featured);
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec">
        <div className="wrap">
          <header className="work-head">
            <PageArt icon="work" color="#c97a22" />
            <p className="eyebrow">{t("Work")}</p>
            <h1 className="legal-title">{t("What we’ve built")}</h1>
            <p className="legal-intro">
              {t("Futels is new, so here is what its founder, Fuyad Hassan, built before Futels: campus apps that are in use, and machine-learning projects from university. Client projects will appear here once they’re live, with each client’s permission.")}
            </p>
          </header>

          <div className="work-grid work-grid-featured">
            {featured.map((p) => <ProjectCard key={p.slug} project={p} lang={lang} />)}
          </div>
          <div className="work-grid">
            {rest.map((p) => <ProjectCard key={p.slug} project={p} lang={lang} />)}
          </div>

          <p className="work-more">
            {t("More, including earlier coursework, on the")} <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">{t("founder’s portfolio")}</a>.
          </p>

          <section className="work-cta" aria-labelledby="work-cta-title">
            <h2 id="work-cta-title">{t("Need custom software?")}</h2>
            <p>{t("Futels Developer builds custom software tools for businesses: billing, stock, staff and reports, made to fit how you work. Tell us what you need, and we’ll tell you the cost and the time.")}</p>
            <a className="pill pill-dark pill-lg" href={href(lang, PROJECT_INQUIRY_HREF)}>{t("Start a project")}</a>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
