// Isolated-world content script: receives transcripts from injected.js (network)
// and falls back to scraping the on-page transcript panel.
(() => {
  const TAG = "__LL_TRANSCRIPT__";
  const lastSaved = new Map(); // id -> signature, avoids redundant writes

  function ids() {
    // /learning/<course-slug>/<video-slug>
    const m = location.pathname.match(/^\/learning\/([^/]+)(?:\/([^/?#]+))?/);
    if (!m) return null;
    return { course: m[1], video: m[2] || "" };
  }

  function titles() {
    const heading =
      document.querySelector("h1")?.textContent?.trim() ||
      document.title.replace(/\s*\|\s*LinkedIn Learning.*$/i, "").trim();
    return { videoTitle: heading, pageTitle: document.title };
  }

  function save(lines, source) {
    const i = ids();
    if (!i || !lines || !lines.length) return;
    const id = `${i.course}/${i.video}`;
    const sig = lines.length + ":" + lines[lines.length - 1].text;
    if (lastSaved.get(id) === sig) return;
    lastSaved.set(id, sig);
    chrome.runtime.sendMessage({
      type: "save",
      record: {
        id,
        course: i.course,
        video: i.video,
        url: location.href,
        ...titles(),
        source,
        savedAt: Date.now(),
        lines,
      },
    });
  }

  // 1. Network capture
  window.addEventListener("message", (e) => {
    if (e.source === window && e.data && e.data.tag === TAG) save(e.data.lines, "network");
  });

  // 2. DOM fallback (selectors are best-effort; LinkedIn changes markup often)
  function scrape() {
    const nodes = document.querySelectorAll(
      '[class*="transcript-line"], [class*="transcript__line"], [data-test-id*="transcript-line"]'
    );
    const lines = [...nodes]
      .map((n) => ({ start: null, text: n.textContent.trim().replace(/\s+/g, " ") }))
      .filter((l) => l.text);
    if (lines.length) save(lines, "dom");
  }
  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(scrape, 1500);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
