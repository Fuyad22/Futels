import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { KeyButtons, MakeKeyForm } from "@/components/admin/api-keys";
import { requireAdmin } from "@/lib/admin";
import { API_PLANS, planOf, usageDay } from "@/lib/api/plans";
import { allKeys, usageOn, type ApiKey } from "@/lib/api/store";
import { cn } from "@/lib/cn";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { formatDhakaTime } from "@/lib/news";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "API keys", robots: PRIVATE_PAGE };
export const dynamic = "force-dynamic";

const card = "rounded-[26px] bg-surface shadow-[0_1px_2px_rgba(20,20,30,0.04),0_18px_40px_-28px_rgba(20,20,30,0.28)]";
const GOOD = "bg-[#e6f0ea] text-[#2f5d4b]";
const CARE = "bg-[#fdf3e3] text-[#7a4a10]";
const BAD = "bg-[#fbeceb] text-[#8c1d18]";
const QUIET = "bg-paper text-muted";

const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;
const planLabels = API_PLANS.map((p) => ({ id: p.id, label: `${p.name}: ${p.daily.toLocaleString("en")} units a day, ${taka(p.priceBdt)}/month` }));

function state(key: ApiKey): { text: string; tone: string } {
  if (!key.active) return { text: "Off", tone: QUIET };
  if (key.paidUntil && key.paidUntil.getTime() < Date.now()) return { text: "Payment due", tone: BAD };
  if (key.paidUntil && key.paidUntil.getTime() < Date.now() + 7 * 86_400_000) return { text: "Ends this week", tone: CARE };
  return { text: "Working", tone: GOOD };
}

/** A paying customer right now (keys with no end date are our own or partners'). */
const isPaying = (key: ApiKey) => key.active && key.paidUntil !== null && key.paidUntil.getTime() > Date.now();

export default async function AdminApiPage() {
  const user = await requireAdmin();
  const databaseReady = isDatabaseConfigured();
  const [keys, today] = databaseReady ? await Promise.all([allKeys(), usageOn(usageDay())]) : [[], new Map()];
  const working = keys.filter((k) => state(k).tone !== QUIET && state(k).tone !== BAD).length;
  const monthly = keys.filter(isPaying).reduce((sum, k) => sum + (planOf(k.plan)?.priceBdt ?? 0), 0);

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="api" />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-5 py-8 sm:px-10 sm:py-12">
        <div>
          <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-tight sm:text-[2.3rem]">API keys</h1>
          <p className="mt-1 text-[15px] text-muted">
            {working === 0 ? "No paid keys are working yet." : `${working} ${working === 1 ? "key is" : "keys are"} working${monthly ? `, about ${taka(monthly)} a month` : ""}.`} Customers ask to buy through the contact form; make their key here once they have paid. Turning a key off takes up to a minute. The docs customers read are at{" "}
            <Link href="/developers" className="font-semibold text-ink underline underline-offset-4">/developers</Link>.
          </p>
        </div>

        {!databaseReady && <p className="rounded-2xl bg-[#fdf3e3] px-4 py-3 text-[14px] text-[#7a4a10]">No database is connected here, so keys can&rsquo;t be made. (On futels.com this works.)</p>}

        <section className={`${card} p-5 sm:p-6`} aria-labelledby="make-title">
          <h2 id="make-title" className="text-[17px] font-semibold">Make a key for a customer who has paid</h2>
          <MakeKeyForm plans={planLabels} />
        </section>

        {keys.length > 0 && (
          <section aria-label="API keys">
            <ul className={`${card} divide-y divide-line overflow-hidden`}>
              {keys.map((key) => {
                const { text, tone } = state(key);
                const plan = planOf(key.plan);
                const used = today.get(key.id);
                return (
                  <li key={key.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-[16px] font-semibold text-ink">{key.name}</span>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tone)}>{text}</span>
                      </span>
                      <span className="text-[13.5px] break-words text-muted">
                        <code className="font-mono">{key.shown}</code> · {plan?.name ?? key.plan} · {key.email}
                      </span>
                      <span className="text-[13.5px] text-muted">
                        Today: {(used?.units ?? 0).toLocaleString("en")} of {(plan?.daily ?? 0).toLocaleString("en")} units, {(used?.calls ?? 0).toLocaleString("en")} calls
                        {key.lastUsedAt ? ` · last used ${formatDhakaTime(key.lastUsedAt.toISOString())}` : " · not used yet"}
                      </span>
                      <span className="text-[12.5px] text-muted">
                        Made {formatDhakaTime(key.createdAt.toISOString())} · {key.paidUntil ? `paid until ${formatDhakaTime(key.paidUntil.toISOString())}` : "no end date"}
                        {key.note ? ` · ${key.note}` : ""}
                      </span>
                    </div>
                    <KeyButtons id={key.id} name={key.name} active={key.active} plan={key.plan} paidUntil={key.paidUntil?.toISOString() ?? null} plans={planLabels} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
