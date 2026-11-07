"use client";

import { useState } from "react";
import type { Lang } from "@/lib/i18n-paths";

const FEED = "https://www.futels.com/news/feed.xml";

// Ways to follow /news without landing on the raw feed file in the browser:
// open it in Feedly, or copy the feed link for any other reader.
const TEXT = {
  en: {
    label: "Get new posts as they come out", feedly: "Follow on Feedly", copied: "Link copied", copy: "Copy RSS link",
    hint: "The RSS link works in any feed reader, such as Inoreader or NetNewsWire.", prompt: "Copy this link into your feed reader:",
  },
  bn: {
    label: "নতুন পোস্ট প্রকাশের সাথে সাথে পান", feedly: "Feedly-তে ফলো করুন", copied: "লিংক কপি হয়েছে", copy: "RSS লিংক কপি করুন",
    hint: "RSS লিংকটি Inoreader বা NetNewsWire-এর মতো যেকোনো ফিড রিডারে কাজ করে। ফিডের পোস্টগুলো ইংরেজিতে।", prompt: "এই লিংকটি আপনার ফিড রিডারে কপি করুন:",
  },
};

export function NewsSubscribe({ lang = "en" }: { lang?: Lang }) {
  const text = TEXT[lang];
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(FEED);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(text.prompt, FEED);
    }
  };

  return (
    <div className="news-subscribe">
      <p className="news-subscribe-label">{text.label}</p>
      <div className="news-subscribe-actions">
        <a
          className="pill pill-dark"
          href={`https://feedly.com/i/subscription/feed/${encodeURIComponent(FEED)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.feedly}
        </a>
        <button type="button" className="pill pill-soft" onClick={copy} aria-live="polite">
          {copied ? text.copied : text.copy}
        </button>
      </div>
      <p className="news-subscribe-hint">{text.hint}</p>
    </div>
  );
}
