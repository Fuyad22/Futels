import { AppHeader } from "@/components/app-header";
import { AddSiteForm, SiteButtons } from "@/components/admin/site-watch";
import { requireAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { formatDhakaTime } from "@/lib/news";
import { SECURITY_PLANS } from "@/lib/security-plans";
import { PRIVATE_PAGE } from "@/lib/seo";
import { CHECK_EVERY, type WatchedSite } from "@/lib/site-watch";
import { allWatchedSites } from "@/lib/site-watch-store";

export const metadata = { title: "Website watch", robots: PRIVATE_PAGE };
// Adding a site checks it right away, which can take a little while.
export const maxDuration = 60;

const card = "rounded-[26px] bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-28px_rgba(20,20,30,0.28)]";
const GOOD = "bg-[#e6f0ea] text-[#2f5d4b]";
const CARE = "bg-[#fdf3e3] text-[#7a4a10]";
const BAD = "bg-[#fbeceb] text-[#8c1d18]";
const QUIET = "bg-paper text-muted";

const planName = (id: WatchedSite["plan"]) => SECURITY_PLANS.find((plan) => plan.id === id)?.name.en ?? id;
const every = (id: WatchedSite["plan"]) => (CHECK_EVERY[id] === 1 ? "every day" : "every week");

/** Short names for the checks, for the "To fix" line. */
const CHECK_NAMES: Record<string, string> = {
  https: "HTTPS", certificate: "certificate", tls: "old TLS", redirect: "http redirect", hsts: "HSTS", csp: "Content Security Policy",
  frames: "framing", nosniff: "nosniff", versions: "version numbers shown", mixed: "insecure content", forms: "insecure form",
  thirdparty: "outside scripts", cookies: "cookies", spf: "SPF", dmarc: "DMARC",
};

function state(site: WatchedSite): { text: string; tone: string } {
  if (!site.active) return { text: "Paused", tone: QUIET };
  if (!site.last) return { text: "Not checked yet", tone: QUIET };
  const { outcome, httpStatus, grade, score } = site.last;
  if (outcome === "down") return { text: httpStatus ? `Shows an error (${httpStatus})` : "Not opening", tone: BAD };
  if (outcome === "blocked") return { text: `Refuses our checker (${httpStatus})`, tone: CARE };
  return { text: `${grade} · ${score}/100`, tone: grade === "A" || grade === "B" ? GOOD : grade === "F" ? BAD : CARE };
}

function Row({ site }: { site: WatchedSite }) {
  const { text, tone } = state(site);
  const toFix = site.last?.toFix ?? [];
  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <a href={`https://${site.host}`} target="_blank" rel="noopener noreferrer" className="text-[16px] font-semibold break-all text-ink underline-offset-4 hover:underline">{site.host}</a>
          <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tone)}>{text}</span>
        </span>
        <span className="text-[13.5px] break-words text-muted">{planName(site.plan)}, {every(site.plan)} · {site.email} · {site.lang === "bn" ? "Bangla" : "English"}</span>
        {toFix.length > 0 && <span className="text-[13.5px] text-muted">To fix: {toFix.map((id) => CHECK_NAMES[id] ?? id).join(", ")}</span>}
        {site.last && (
          <span className="text-[12.5px] text-muted">
            Checked {formatDhakaTime(site.last.at.toISOString())}
            {site.active ? ` · next check after ${formatDhakaTime(site.nextCheckAt.toISOString())}` : ""}
          </span>
        )}
        {site.last?.emailed === "sent" && <span className="text-[12.5px] font-semibold text-[#2b4a7a]">The customer was emailed after the last check.</span>}
        {site.last?.emailed === "failed" && <span className="text-[12.5px] font-semibold text-[#8c1d18]">The alert email couldn&rsquo;t be sent. We&rsquo;ll try again at the next check.</span>}
      </div>
      <SiteButtons id={site.id} host={site.host} active={site.active} />
    </li>
  );
}

export default async function AdminSecurityPage() {
  const user = await requireAdmin();
  const databaseReady = isDatabaseConfigured();
  const sites = databaseReady ? await allWatchedSites() : [];
  const watching = sites.filter((site) => site.active).length;

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="watch" />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-5 py-8 sm:px-10 sm:py-12">
        <div>
          <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-tight sm:text-[2.3rem]">Website watch</h1>
          <p className="mt-1 text-[15px] text-muted">
            {watching === 0 ? "No websites are being watched." : `${watching} ${watching === 1 ? "website is" : "websites are"} being watched.`} Customers get an email when something gets worse, the certificate is about to expire, or the site doesn&rsquo;t open.
          </p>
        </div>

        {!databaseReady && (
          <p className="rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[14px] text-[#7a4a10]">No database is connected here, so websites can&rsquo;t be added. (On futels.com this works.)</p>
        )}
        {databaseReady && !process.env.RESEND_API_KEY && (
          <p className="rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[14px] text-[#7a4a10]">Email isn&rsquo;t set up here (RESEND_API_KEY is needed), so alerts can&rsquo;t be sent.</p>
        )}

        <section className={`${card} p-5 sm:p-6`} aria-labelledby="add-title">
          <h2 id="add-title" className="text-[17px] font-semibold">Add a customer&rsquo;s website</h2>
          <AddSiteForm
            plans={SECURITY_PLANS.map((plan) => ({ id: plan.id, label: `${plan.name.en}: ${plan.sites} ${plan.sites === 1 ? "site" : "sites"}, ${every(plan.id)}` }))}
          />
        </section>

        {sites.length > 0 && (
          <section aria-label="Watched websites">
            <ul className={`${card} divide-y divide-line overflow-hidden`}>
              {sites.map((site) => <Row key={site.id} site={site} />)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
