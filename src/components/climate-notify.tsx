"use client";

import { useEffect, useState } from "react";
import type { ClimateCopy } from "@/lib/climate/copy";
import { DISTRICTS, DIVISIONS, type DivisionKey } from "@/lib/climate/districts";
import type { Lang } from "@/lib/i18n-paths";

// "Get warnings as notifications": turns Futels Climate's push notifications on or off in this browser, for one
// district. The worker (public/climate-sw.js) lives at a scope with no pages, so it never controls the site.

const SW_URL = "/climate-sw.js";
const SW_SCOPE = "/futels-climate-push/";
const API = "/api/climate/push";
const SAVED_KEY = "futels-climate-push-district";

type State =
  | { kind: "loading" }
  | { kind: "hidden" } // the server has notifications switched off: show nothing
  | { kind: "unsupported" }
  | { kind: "off"; message?: "off" | "blocked" | "failed" }
  | { kind: "working" }
  | { kind: "on"; district: string; saved?: boolean };

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const supported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function activeRegistration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  if (reg.active) return reg;
  const worker = reg.installing ?? reg.waiting;
  await new Promise<void>((resolve, reject) => {
    if (!worker) return reject(new Error("no worker"));
    const timer = setTimeout(() => reject(new Error("worker timeout")), 15_000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") {
        clearTimeout(timer);
        resolve();
      }
    });
  });
  return reg;
}

async function save(subscription: PushSubscription, district: string, lang: Lang): Promise<boolean> {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscription: subscription.toJSON(), district, lang }),
  });
  return res.ok;
}

export function ClimateNotify({ lang, copy, district }: { lang: Lang; copy: ClimateCopy; district: string }) {
  const t = copy.notify;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [choice, setChoice] = useState<string | null>(null);
  const chosen = choice ?? district;

  // What this browser can do, and whether it's already subscribed.
  useEffect(() => {
    let live = true;
    (async () => {
      const res = await fetch(API, { cache: "no-store" }).catch(() => null);
      if (!res?.ok) return { kind: "hidden" } as State;
      if (!supported()) return { kind: "unsupported" } as State;
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        return { kind: "on", district: localStorage.getItem(SAVED_KEY) ?? district } as State;
      }
      return { kind: "off" } as State;
    })()
      .catch(() => ({ kind: "hidden" }) as State)
      .then((next) => {
        if (live) setState(next);
      });
    return () => {
      live = false;
    };
    // Only on first load: the map's district is just the starting choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function turnOn() {
    setState({ kind: "working" });
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState({ kind: "off", message: permission === "denied" ? "blocked" : undefined });
      const keyRes = await fetch(API, { cache: "no-store" });
      if (!keyRes.ok) throw new Error("no key");
      const { publicKey } = (await keyRes.json()) as { publicKey: string };
      const reg = await activeRegistration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      if (!(await save(sub, chosen, lang))) throw new Error("save failed");
      localStorage.setItem(SAVED_KEY, chosen);
      setState({ kind: "on", district: chosen });
    } catch {
      setState({ kind: "off", message: "failed" });
    }
  }

  async function changeDistrict(next: string) {
    setState({ kind: "working" });
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (!sub || !(await save(sub, next, lang))) throw new Error("save failed");
      localStorage.setItem(SAVED_KEY, next);
      setState({ kind: "on", district: next, saved: true });
    } catch {
      setState({ kind: "off", message: "failed" });
    }
  }

  async function turnOff() {
    setState({ kind: "working" });
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch(API, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
    } catch {
      // The browser forgetting it is what matters; the server drops dead addresses on its own.
    }
    localStorage.removeItem(SAVED_KEY);
    setState({ kind: "off", message: "off" });
  }

  if (state.kind === "loading" || state.kind === "hidden") return null;

  const placeOf = (key: string) => DISTRICTS.find((d) => d.key === key)?.[lang] ?? key;
  const byDivision = (Object.keys(DIVISIONS) as DivisionKey[]).map((div) => ({
    div,
    districts: DISTRICTS.filter((d) => d.division === div).sort((a, b) => a[lang].localeCompare(b[lang], lang === "bn" ? "bn" : "en")),
  }));
  const select = (value: string, onChange: (v: string) => void, disabled: boolean) => (
    <label className="clim-notify-field">
      <span>{t.district}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        {byDivision.map(({ div, districts }) => (
          <optgroup key={div} label={DIVISIONS[div][lang]}>
            {districts.map((d) => (
              <option key={d.key} value={d.key}>{d[lang]}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  return (
    <div className="clim-notify">
      <div className="clim-notify-text">
        <h2 className="clim-h2">{t.title}</h2>
        <p>{t.text}</p>
        <p className="clim-notify-note">{t.note}</p>
      </div>
      <div className="clim-notify-act" aria-live="polite">
        {state.kind === "unsupported" ? (
          <p className="clim-notify-msg">{t.unsupported}</p>
        ) : state.kind === "on" ? (
          <>
            <p className="clim-notify-on">
              <span className="clim-notify-dot" aria-hidden="true" />
              {t.isOn.replace("{place}", placeOf(state.district))}
              {state.saved && <span className="clim-notify-saved"> · {t.saved}</span>}
            </p>
            {select(state.district, changeDistrict, false)}
            <button type="button" className="pill pill-soft" onClick={turnOff}>{t.turnOff}</button>
          </>
        ) : (
          <>
            {select(chosen, setChoice, state.kind === "working")}
            <button type="button" className="pill pill-dark" onClick={turnOn} disabled={state.kind === "working"}>
              {state.kind === "working" ? t.working : t.turnOn}
            </button>
            {state.kind === "off" && state.message && <p className="clim-notify-msg">{t[state.message]}</p>}
          </>
        )}
      </div>
    </div>
  );
}
