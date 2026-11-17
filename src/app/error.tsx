"use client";

import Link from "next/link";
import { useEffect } from "react";
import "./marketing.css";
import "./marketing-legal.css";

// Shown when a page fails to render. The nav and footer are left out on purpose:
// they may be what failed.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : null;

  return (
    <div className="futels-marketing">
      <main id="top" className="band band-light legal-sec oops-sec">
        <div className="wrap-narrow">
          <p className="oops-code">Error{digest ? ` · ${digest}` : ""}</p>
          <h1 className="legal-title">Something went wrong on our side.</h1>
          <p className="legal-intro">
            Please try again. If it keeps happening, email{" "}
            <a href="mailto:support@futels.tech">support@futels.tech</a>
            {digest ? " with the code above" : ""} and we&rsquo;ll look into it.
          </p>
          <div className="oops-actions">
            <button type="button" className="pill pill-dark pill-lg" onClick={() => retry()}>Try again</button>
            <Link className="pill pill-soft pill-lg" href="/">Go to the homepage</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
