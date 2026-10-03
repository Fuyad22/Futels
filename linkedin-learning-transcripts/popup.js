const $ = (s) => document.querySelector(s);
const fmt = (ms) => {
  if (ms == null) return "";
  const s = Math.floor(ms / 1000);
  return `[${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}] `;
};
const toText = (r) => r.lines.map((l) => fmt(l.start) + l.text).join("\n");
const toMd = (r) =>
  `# ${r.videoTitle || r.video}\n\nCourse: ${r.course}  \nSource: ${r.url}  \nSaved: ${new Date(r.savedAt).toISOString()}\n\n${toText(r)}\n`;

function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name.replace(/[^\w.-]+/g, "_");
  a.click();
  URL.revokeObjectURL(a.href);
}

async function all() {
  const data = await chrome.storage.local.get(null);
  return Object.entries(data)
    .filter(([k]) => k.startsWith("t:"))
    .map(([, v]) => v)
    .sort((a, b) => b.savedAt - a.savedAt);
}

async function render() {
  const q = $("#q").value.toLowerCase();
  const recs = (await all()).filter(
    (r) => !q || (r.videoTitle + " " + r.course + " " + toText(r)).toLowerCase().includes(q)
  );
  const list = $("#list");
  list.textContent = recs.length ? "" : "No transcripts saved yet. Open a LinkedIn Learning video.";
  for (const r of recs) {
    const row = document.createElement("div");
    row.className = "row";
    const t = document.createElement("div");
    t.className = "t";
    t.textContent = r.videoTitle || r.video;
    const m = document.createElement("div");
    m.className = "m";
    m.textContent = `${r.course} · ${r.lines.length} lines · ${new Date(r.savedAt).toLocaleDateString()}`;
    row.append(t, m);
    for (const [label, fn] of [
      ["TXT", () => download(r.id + ".txt", toText(r), "text/plain")],
      ["MD", () => download(r.id + ".md", toMd(r), "text/markdown")],
      ["Open", () => chrome.tabs.create({ url: r.url })],
      ["Delete", async () => { await chrome.storage.local.remove("t:" + r.id); render(); }],
    ]) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      row.append(b);
    }
    list.append(row);
  }
}

$("#q").oninput = render;
$("#all-json").onclick = async () => download("linkedin-learning-transcripts.json", JSON.stringify(await all(), null, 2), "application/json");
$("#all-md").onclick = async () => download("linkedin-learning-transcripts.md", (await all()).map(toMd).join("\n---\n\n"), "text/markdown");
render();
