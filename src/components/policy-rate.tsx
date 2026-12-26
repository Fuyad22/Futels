"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { BB_POLICY_RATES, policyRate } from "@/lib/policy-rate";

const never = () => () => {};
const dhakaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

/** Bangladesh Bank's policy rate today. The page is built once and then stays for weeks, so the browser checks the date again.
 *  `starts` is the first day of every rate in words: written on the server, because browsers don't all spell Bangla months the same. */
export function PolicyRate({ lang, built, starts }: { lang: Lang; built: string; starts: string[] }) {
  const bn = lang === "bn";
  const { now, next } = policyRate(useSyncExternalStore(never, dhakaToday, () => built));
  const percent = (text: string) => `${bn ? text.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : text}%`;
  const since = starts[BB_POLICY_RATES.indexOf(now)];
  return (
    <div className="ffn-rate">
      <p>{bn ? "বাংলাদেশ ব্যাংকের পলিসি রেট" : "Bangladesh Bank’s policy rate"}</p>
      <p><strong>{percent(now.percent)}</strong> {bn ? `${since} থেকে` : `since ${since}`}</p>
      <p>
        {next && (bn ? `${starts[BB_POLICY_RATES.indexOf(next)]} থেকে হবে ${percent(next.percent)}। ` : `From ${starts[BB_POLICY_RATES.indexOf(next)]} it will be ${percent(next.percent)}. `)}
        {bn ? "ব্যাংকগুলো এর চেয়ে বেশি হারে লোন দেয়, তাই নিজের ব্যাংকের হারটা জেনে নিন।" : "Banks lend above this rate, so ask yours for its own."}
      </p>
    </div>
  );
}
