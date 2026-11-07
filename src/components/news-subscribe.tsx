"use client";

import { useState } from "react";

const FEED = "https://www.futels.com/news/feed.xml";

// Ways to follow /news without landing on the raw feed file in the browser:
// open it in Feedly, or copy the feed link for any other reader.
export function NewsSubscribe() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(FEED);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link into your feed reader:", FEED);
    }
  };

  return (
    <div className="news-subscribe">
      <p className="news-subscribe-label">Get new posts as they come out</p>
      <div className="news-subscribe-actions">
        <a
          className="pill pill-dark"
          href={`https://feedly.com/i/subscription/feed/${encodeURIComponent(FEED)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Follow on Feedly
        </a>
        <button type="button" className="pill pill-soft" onClick={copy} aria-live="polite">
          {copied ? "Link copied" : "Copy RSS link"}
        </button>
      </div>
      <p className="news-subscribe-hint">The RSS link works in any feed reader, such as Inoreader or NetNewsWire.</p>
    </div>
  );
}
