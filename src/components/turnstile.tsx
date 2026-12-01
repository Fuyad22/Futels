"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type TurnstileOptions = {
  sitekey: string;
  theme?: "auto" | "light" | "dark";
  appearance?: "always" | "execute" | "interaction-only";
  size?: "normal" | "flexible" | "compact";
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

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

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

type Props = Omit<TurnstileOptions, "sitekey"> & { className?: string; style?: CSSProperties };

/**
 * Cloudflare Turnstile widget. Place it inside a <form>: it adds a hidden `cf-turnstile-response`
 * field that the server action checks (lib/turnstile.ts). Renders nothing until
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 */
export function Turnstile({ className, style, theme = "auto", appearance = "always", size = "normal" }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !container) return;
    let widgetId: string | null = null;
    let cancelled = false;

    loadScript()
      .then(() => {
        if (cancelled || !window.turnstile) return;
        widgetId = window.turnstile.render(container, { sitekey: SITE_KEY, theme, appearance, size });
      })
      .catch((error) => console.error(error));

    // Tokens are single-use, so get a fresh one after each submit. Deferred so React reads the
    // form data before the field is cleared.
    const form = container.closest("form");
    const handleSubmit = () => {
      setTimeout(() => {
        if (widgetId) window.turnstile?.reset(widgetId);
      }, 0);
    };
    form?.addEventListener("submit", handleSubmit);

    return () => {
      cancelled = true;
      form?.removeEventListener("submit", handleSubmit);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [theme, appearance, size]);

  if (!SITE_KEY) return null;
  return <div ref={containerRef} className={className} style={style} />;
}
