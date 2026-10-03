// Runs in the page's own JS context. Watches fetch/XHR responses for transcript
// payloads and forwards them to the content script via postMessage.
(() => {
  const TAG = "__LL_TRANSCRIPT__";

  // Find arrays of {caption, transcriptStartAt} anywhere in a JSON payload.
  function findLines(node, out = [], depth = 0) {
    if (!node || typeof node !== "object" || depth > 12) return out;
    if (Array.isArray(node)) {
      if (node.length && node.every((x) => x && typeof x === "object" && "caption" in x)) {
        out.push(node);
      } else {
        node.forEach((x) => findLines(x, out, depth + 1));
      }
    } else {
      Object.values(node).forEach((x) => findLines(x, out, depth + 1));
    }
    return out;
  }

  function normalize(lines) {
    return lines
      .map((l) => {
        const c = l.caption;
        const text = typeof c === "string" ? c : c && (c.text || c.value) || "";
        const start = l.transcriptStartAt ?? l.startMs ?? l.start ?? null;
        return { start, text: String(text).trim() };
      })
      .filter((l) => l.text);
  }

  function inspect(url, text) {
    if (!text || !/caption/.test(text) || !/transcript/i.test(url + text.slice(0, 2000))) return;
    try {
      const lines = findLines(JSON.parse(text)).sort((a, b) => b.length - a.length)[0];
      if (lines) {
        window.postMessage({ tag: TAG, url, lines: normalize(lines) }, "*");
      }
    } catch (_) {}
  }

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
      res.clone().text().then((t) => inspect(url, t)).catch(() => {});
    } catch (_) {}
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.addEventListener("load", () => {
      try {
        if (this.responseType === "" || this.responseType === "text") inspect(String(url), this.responseText);
      } catch (_) {}
    });
    return origOpen.call(this, method, url, ...rest);
  };
})();
