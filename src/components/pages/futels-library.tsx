import { Library } from "@/components/library";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { LIBRARY_COPY } from "@/lib/library/copy";
import type { Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import "@/app/marketing.css";
import "@/app/marketing-futels-library.css";

/** Futels Library: free books, Bangla classics, research and theses, and where to get school textbooks. */
export function FutelsLibraryPage({ lang }: { lang: Lang }) {
  const copy = LIBRARY_COPY[lang];
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec lib-page">
        <div className="wrap">
          <ProductHero icon="futels-library" name="Futels Library" color="#a8402f" chip={copy.chip} chipClass="chip-in-development" title={copy.title} intro={copy.intro} />
          <Library lang={lang} copy={copy} />
          <section className="lib-about" aria-labelledby="lib-about-title" {...later(350, 200)}>
            <h2 id="lib-about-title">{copy.aboutTitle}</h2>
            {copy.about.map((p) => <p key={p}>{p}</p>)}
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="Library" icon="futels-library" />
    </div>
  );
}
