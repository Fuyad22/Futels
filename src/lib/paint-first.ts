// Lets a built page be drawn before its scripts start (scripts/paint-first.mts uses this on the home page).
//
// Next.js puts its script files (about 160 KB) at the top of every page, each marked to run the moment it arrives. They
// share the connection with the fonts and the first picture, and on a good one they arrive before the page has been drawn
// at all: the visitor looks at an empty screen while they run. Here they are asked for once the first words or picture are
// on screen. Where a browser can't tell us that, or the page opens in a background tab, they start right away, and after
// four seconds they start in any case. (The page's "load" event is no sign: it can come before the first paint.)

const SCRIPT = /<script src="(\/_next\/static\/[^"]+\.js(?:\?[^"]*)?)" async=""><\/script>/g;

/** Runs in the visitor's browser, before anything else has loaded, so it is plain old JavaScript. */
const STARTER = `(function(files){
var started=false,page=document;
function start(){
if(started)return;
started=true;
files.forEach(function(file){var s=page.createElement("script");s.async=true;s.src=file;page.head.appendChild(s)});
}
var types=window.PerformanceObserver&&PerformanceObserver.supportedEntryTypes;
if(page.visibilityState!=="visible"||!types||types.indexOf("paint")<0)return start();
new PerformanceObserver(function(list,watcher){
if(!list.getEntriesByName("first-contentful-paint").length)return;
watcher.disconnect();
start();
}).observe({type:"paint",buffered:true});
setTimeout(start,4000);
})`;

/** The page with its scripts starting after the first paint, or null when it isn't built the way we know (then it stays as it is). */
export function scriptsAfterPaint(html: string): string | null {
  const files = [...new Set([...html.matchAll(SCRIPT)].map((match) => match[1]))];
  if (files.length < 3 || !html.includes('<script id="_R_">') || !html.includes("</body>")) return null;

  const page = files.reduce((rest, file) => rest.replace(`<link rel="preload" as="script" fetchPriority="low" href="${file}"/>`, ""), html.replace(SCRIPT, ""));
  const list = JSON.stringify(files.map((file) => file.replaceAll("&amp;", "&"))).replaceAll("<", "\\u003c");
  const end = page.lastIndexOf("</body>");
  return `${page.slice(0, end)}<script>${STARTER}(${list})</script>${page.slice(end)}`;
}
