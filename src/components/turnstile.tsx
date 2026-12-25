"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type TurnstileOptions = {
  sitekey: string;
  theme?: "auto" | "light" | "dark";
  appearance?: "always" | "execute" | "interaction-only";
  size?: "normal" | "flexible" | "compact";
  language?: string;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  "before-interactive-callback"?: () => void;
  "after-interactive-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileOptions) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const FIELD = "cf-turnstile-response";

let scriptPromise: Promise<void> | null = null;

// Added from JavaScript rather than as a <script> tag, so the static pages' hashed CSP
// (lib/csp-policy.ts) only has to allow the challenges.cloudflare.com host.
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

type Props = Pick<TurnstileOptions, "theme" | "appearance" | "size" | "language"> & {
  /** Told when Cloudflare starts and stops showing its "tick the box" check. Pass a function that stays the same (a state setter). */
  onBox?: (showing: boolean) => void;
  className?: string;
  style?: CSSProperties;
};

/**
 * Cloudflare Turnstile widget. Place it inside a <form>: it adds a hidden `cf-turnstile-response`
 * field that the server action checks (lib/turnstile.ts). Renders nothing until
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 *
 *  - With appearance "interaction-only" (the public forms) most people see nothing, and Cloudflare's
 *    script loads only when the visitor first touches the form, so pages stay fast.
 *  - If Send is pressed before the check has finished, the form waits for it and then sends itself.
 *    After 8 seconds it sends anyway (the server has the final word), unless Cloudflare is showing
 *    its "tick the box" check, which then sends the form once ticked.
 *  - Tokens work once, so a fresh one is fetched after every submit.
 */
export function Turnstile({ className, style, theme = "auto", appearance = "always", size = "normal", language, onBox }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const form = container?.closest("form");
    if (!SITE_KEY || !container) return;
    let widgetId: string | null = null;
    let starting = false;
    let cancelled = false;
    let token = "";
    let waiting = false;
    let bypass = false;
    let timer: number | undefined;
    let submitter: HTMLElement | null = null; // which button was pressed (a form can have two)

    // Send a held form now (with or without a token).
    const release = () => {
      window.clearTimeout(timer);
      if (!waiting || !form) return;
      waiting = false;
      bypass = !token;
      const button = submitter && form.contains(submitter) ? submitter : undefined;
      submitter = null;
      form.requestSubmit(button);
    };

    const start = () => {
      if (widgetId || starting || cancelled) return;
      starting = true;
      loadScript()
        .then(() => {
          if (cancelled || !window.turnstile) return;
          widgetId = window.turnstile.render(container, {
            sitekey: SITE_KEY,
            theme,
            appearance,
            size,
            language: language ?? (document.documentElement.lang === "bn" ? "bn" : "auto"),
            callback: (value) => {
              token = value;
              release();
            },
            "expired-callback": () => {
              token = "";
            },
            "error-callback": () => {
              token = "";
              release();
            },
            "before-interactive-callback": () => onBox?.(true),
            "after-interactive-callback": () => onBox?.(false),
          });
        })
        .catch((error) => {
          console.error(error);
          starting = false;
          release();
        });
    };

    const handleSubmit = (event: SubmitEvent) => {
      if (bypass) {
        bypass = false;
        return;
      }
      const field = form?.querySelector<HTMLInputElement>(`input[name="${FIELD}"]`);
      if (token || field?.value) {
        // Going through. Tokens are single-use, so get a fresh one. Deferred so React reads the
        // form data before the field is cleared.
        token = "";
        setTimeout(() => {
          if (widgetId) window.turnstile?.reset(widgetId);
        }, 0);
        return;
      }
      // No token yet: hold the form until the check is done.
      event.preventDefault();
      submitter = event.submitter;
      if (waiting) return;
      waiting = true;
      start();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (container.offsetHeight > 0) return; // "tick the box" is showing: wait for the tick
        release();
      }, 8000);
    };

    // A visible widget is shown straight away; an invisible one waits until the form is used.
    if (appearance === "interaction-only") {
      form?.addEventListener("focusin", start, { once: true });
      form?.addEventListener("pointerdown", start, { once: true });
    } else {
      start();
    }
    form?.addEventListener("submit", handleSubmit, { capture: true });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      form?.removeEventListener("focusin", start);
      form?.removeEventListener("pointerdown", start);
      form?.removeEventListener("submit", handleSubmit, { capture: true });
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [theme, appearance, size, language, onBox]);

  if (!SITE_KEY) return null;
  return <div ref={containerRef} className={className ? `captcha-box ${className}` : "captcha-box"} style={style} />;
}
