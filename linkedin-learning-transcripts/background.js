// Stores each transcript under its own key: "t:<course>/<video>".
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === "save") {
    const key = "t:" + msg.record.id;
    chrome.storage.local.get(key).then((cur) => {
      const old = cur[key];
      // Prefer timestamped network data over a DOM scrape of the same video.
      if (old && old.source === "network" && msg.record.source === "dom") return reply({ skipped: true });
      chrome.storage.local.set({ [key]: msg.record }).then(() => {
        chrome.action.setBadgeText({ text: "✓" });
        setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
        reply({ ok: true });
      });
    });
    return true;
  }
});
