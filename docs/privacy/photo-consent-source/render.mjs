// Renders doc.html to a PDF with headless Chrome, so Tiro Bangla shapes correctly.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const HERE = dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9451;
const out = process.argv[2] || resolve(HERE, 'out.pdf');

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${resolve(HERE, 'chrome')}`,
  '--allow-file-access-from-files', '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targets() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {}
    await sleep(500);
  }
  throw new Error('Chrome did not come up');
}

const page = await targets();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const waiting = new Map();
await new Promise((r) => { ws.onopen = r; });
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const n = ++id;
  waiting.set(n, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
const url = 'file:///' + resolve(HERE, 'doc.html').replace(/\\/g, '/');
await send('Page.navigate', { url });
await sleep(2500);
// make sure every @font-face has actually loaded before printing
const fonts = await send('Runtime.evaluate', {
  expression: 'document.fonts.ready.then(() => document.fonts.size)',
  awaitPromise: true, returnByValue: true,
});
console.log('font faces loaded:', fonts.result.value);
const check = await send('Runtime.evaluate', {
  expression: `(() => {
     const el = document.querySelector('.bn');
     const w = el.getBoundingClientRect().width;
     return JSON.stringify({ bangla_rendered: w > 50, pages: document.querySelectorAll('.page').length });
   })()`,
  returnByValue: true,
});
console.log('check:', check.result.value);

const { data } = await send('Page.printToPDF', {
  printBackground: true, preferCSSPageSize: true,
  marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
});
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from(data, 'base64'));
console.log('wrote', out, Buffer.from(data, 'base64').length, 'bytes');
ws.close();
chrome.kill();
process.exit(0);
