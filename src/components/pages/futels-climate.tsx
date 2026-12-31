import { preload } from "react-dom";
import { ClimateDashboard } from "@/components/climate-dashboard";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { CLIMATE_COPY } from "@/lib/climate/copy";
import { CLIMATE_APK } from "@/lib/store";
import type { Lang } from "@/lib/i18n";
import { later } from "@/lib/later";
import "@/app/marketing.css";
import "@/app/marketing-futels-climate.css";

/** Futels Climate: today's weather for all 64 districts on one map (the dashboard loads it in the browser). */
export function FutelsClimatePage({ lang }: { lang: Lang }) {
  const copy = CLIMATE_COPY[lang];
  // The browser starts on the forecast with the page itself, instead of waiting for the dashboard's code.
  preload("/api/climate", { as: "fetch", crossOrigin: "anonymous" });
  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec clim-page">
        <div className="wrap">
          <ProductHero
            guide={{ slug: "futels-climate", lang }}
            icon="futels-climate" name="Futels Climate" color="#2b6cb0"
            chip={copy.chip} chipClass="chip-in-development"
            title={copy.title}
            intro={copy.intro}
          >
            <a className="pill pill-dark pill-lg" href={CLIMATE_APK.file} download>{copy.app} (APK)</a>
            <p className="clim-app-note">{copy.appNote.replace("{size}", lang === "bn" ? CLIMATE_APK.sizeBn : CLIMATE_APK.size)}</p>
          </ProductHero>

          <ClimateDashboard lang={lang} copy={copy} />

          <section className="clim-about" aria-labelledby="clim-about-title" {...later(1220, 660)}>
            <h2 id="clim-about-title" className="clim-h2">{copy.aboutTitle}</h2>
            <p>
              {copy.aboutSource}{" "}
              <a href="https://api.met.no/" rel="noopener" target="_blank">MET Norway</a>
              {" · "}
              <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener license" target="_blank">CC BY 4.0</a>
            </p>
            <p>{copy.aboutLive}</p>
            <p>{copy.aboutTown}</p>
            <p>{copy.aboutLevels}</p>
            <p>
              {copy.aboutOfficial}{" "}
              <a href="https://www.bmd.gov.bd/" rel="noopener" target="_blank">bmd.gov.bd</a>
            </p>
            <p>
              {copy.aboutClimate}{" "}
              <a href="https://crudata.uea.ac.uk/cru/data/hrg/" rel="noopener" target="_blank">CRU TS</a>
              {" · "}
              <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="noopener license" target="_blank">OGL v3</a>
            </p>
            <p>
              {copy.aboutAir.replace("{year}", String(new Date().getFullYear()))}{" "}
              <a href="https://atmosphere.copernicus.eu/" rel="noopener" target="_blank">CAMS</a>
            </p>
            <p className="clim-about-small">
              {copy.aboutMap}{" "}
              <a href="https://www.geoboundaries.org/" rel="noopener" target="_blank">geoboundaries.org</a>
              {" · "}
              <a href="https://github.com/nuhil/bangladesh-geocode" rel="noopener" target="_blank">bangladesh-geocode</a>
            </p>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="Climate" icon="futels-climate" />
    </div>
  );
}
