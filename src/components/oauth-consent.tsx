"use client";

import { useState, useTransition } from "react";
import { consentAction } from "@/lib/api/oauth-actions";

// The consent card on /oauth/authorize: which key the app may use, and Allow / Cancel.

type Key = { id: string; shown: string; name: string; plan: string; daily: number; until: string | null };

const CAN = ["Weather and warnings for every union, and air quality by district", "Check messages and links for scams", "Check a website's security", "Search books and research, and today's market prices"];

export function ConsentForm({ appName, backHost, account, request, keys }: { appName: string; backHost: string; account: string; request: Record<string, string>; keys: Key[] }) {
  const [picked, setPicked] = useState(keys[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"allow" | "deny" | null>(null);
  const [, startTransition] = useTransition();

  const decide = (decision: "allow" | "deny") => {
    setError(null);
    setBusy(decision);
    const data = new FormData();
    for (const [k, v] of Object.entries(request)) if (v) data.set(k, v);
    data.set("decision", decision);
    data.set("key", picked);
    startTransition(async () => {
      try {
        const result = await consentAction(data);
        if ("url" in result) {
          window.location.assign(result.url);
          return;
        }
        setError(result.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
      setBusy(null);
    });
  };

  return (
    <div>
      <p className="text-[13px] font-medium text-muted">Signed in as {account}</p>
      <h1 className="mt-3 text-[22px] leading-snug font-semibold tracking-tight text-ink">
        <span className="break-words">{appName}</span> wants to use your Futels API
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        After you allow it, you go back to <strong className="font-semibold break-all text-ink">{backHost}</strong>. Only continue if you started this there.
      </p>

      <ul className="mt-5 flex flex-col gap-2 text-[14.5px] text-ink">
        {CAN.map((line) => (
          <li key={line} className="flex gap-2.5">
            <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-ink/60" />
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">It can&rsquo;t see your account, email or payments. Its calls count toward the key&rsquo;s daily units.</p>

      {keys.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-[#fdf3e3] px-4 py-3.5 text-[14px] leading-relaxed text-[#7a4a10]">
          No paid API key is linked to {account}. Keys come with a paid plan.{" "}
          <a href="/developers" className="font-semibold underline underline-offset-4">See plans</a>. If you already have one, sign in with the email address it was made for.
        </div>
      ) : (
        <fieldset className="mt-6">
          <legend className="mb-2 text-[13.5px] font-semibold text-ink">Use this key</legend>
          <div className="flex flex-col gap-2">
            {keys.map((k) => (
              <label key={k.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${picked === k.id ? "border-ink bg-white" : "border-line bg-white/60 hover:border-ink/40"}`}>
                <input type="radio" name="key" value={k.id} checked={picked === k.id} onChange={() => setPicked(k.id)} className="h-4 w-4 accent-ink" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[14.5px] font-semibold text-ink">{k.name} · {k.plan}</span>
                  <span className="text-[12.5px] text-muted">
                    <code className="font-mono">{k.shown}</code> · {k.daily.toLocaleString("en")} units a day{k.until ? ` · paid until ${k.until}` : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fbeceb] px-4 py-3 text-[14px] text-[#8c1d18]">{error}</p>}

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => decide("deny")} disabled={busy !== null} className="inline-flex h-11 items-center justify-center rounded-full px-5 text-[14.5px] font-semibold text-ink transition hover:bg-black/[0.05] disabled:opacity-50">
          {busy === "deny" ? "Cancelling…" : "Cancel"}
        </button>
        <button type="button" onClick={() => decide("allow")} disabled={busy !== null || !picked} className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40">
          {busy === "allow" ? "Connecting…" : "Allow"}
        </button>
      </div>
      <p className="mt-5 text-[12.5px] leading-relaxed text-muted">To disconnect later, remove Futels in {appName}&rsquo;s settings. Turning the key off also ends it.</p>
    </div>
  );
}
